import 'server-only';
import {
  FieldValue,
  type DocumentReference,
  type DocumentSnapshot,
  type Firestore,
  type Transaction,
} from 'firebase-admin/firestore';
import { generateOrderNumber } from '@/lib/core/order-number';
import { priceOrder, type PricedOrder, type PricingLine } from '@/lib/core/pricing';
import { HttpError } from '@/lib/errors';
import { adminDb } from '@/lib/server/firebase-admin';
import type {
  Address,
  CheckoutLineInput,
  DealerPrice,
  Order,
  OrderPayment,
  OrderStatus,
  PricingTier,
  Product,
  StatusHistoryEntry,
  UserProfile,
} from '@/lib/types';

/** An order document as written by the server (timestamps are sentinels). */
type OrderWrite = Omit<Order, 'createdAt' | 'updatedAt'> & { createdAt: FieldValue; updatedAt: FieldValue };

type GetAll = (...refs: DocumentReference[]) => Promise<DocumentSnapshot[]>;

const ordersCollection = (db: Firestore) => db.collection('orders');

/** Loads products (and dealer prices for the dealer tier) for each cart line. */
async function loadPricingLines(
  db: Firestore,
  getAll: GetAll,
  items: CheckoutLineInput[],
  tier: PricingTier,
): Promise<PricingLine[]> {
  const productRefs = items.map((item) => db.doc(`products/${item.productId}`));
  const priceRefs = tier === 'dealer' ? items.map((item) => db.doc(`dealerPrices/${item.productId}`)) : [];
  const snapshots = await getAll(...productRefs, ...priceRefs);

  return items.map((item, i) => {
    const productSnap = snapshots[i];
    const priceSnap = tier === 'dealer' ? snapshots[items.length + i] : undefined;
    return {
      ...item,
      product: productSnap.exists ? { ...(productSnap.data() as Product), id: productSnap.id } : undefined,
      dealerPrice: priceSnap?.exists ? (priceSnap.data() as DealerPrice) : undefined,
    };
  });
}

function decrementStock(tx: Transaction, db: Firestore, items: Pick<CheckoutLineInput, 'productId' | 'qty'>[]) {
  for (const item of items) {
    tx.update(db.doc(`products/${item.productId}`), { stock: FieldValue.increment(-item.qty) });
  }
}

function buildOrder(params: {
  id: string;
  orderNumber: string;
  user: UserProfile;
  tier: PricingTier;
  priced: PricedOrder;
  address: Address;
  payment: OrderPayment;
  status: OrderStatus;
  note: string;
}): OrderWrite {
  const { user, priced } = params;
  return {
    id: params.id,
    orderNumber: params.orderNumber,
    userId: user.uid,
    userName: user.name ?? '',
    userEmail: user.email ?? '',
    userPhone: user.phone ?? '',
    role: params.tier,
    ...priced,
    address: params.address,
    payment: params.payment,
    status: params.status,
    statusHistory: [{ status: params.status, at: Date.now(), note: params.note }],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };
}

interface CheckoutParams {
  user: UserProfile;
  tier: PricingTier;
  items: CheckoutLineInput[];
  address: Address;
}

/** COD: price, decrement stock and create a `placed` order atomically. */
export async function placeCodOrder({ user, tier, items, address }: CheckoutParams): Promise<OrderWrite> {
  const db = adminDb();
  const ref = ordersCollection(db).doc();
  const orderNumber = generateOrderNumber();

  return db.runTransaction(async (tx) => {
    const lines = await loadPricingLines(db, (...refs) => tx.getAll(...refs), items, tier);
    const order = buildOrder({
      id: ref.id,
      orderNumber,
      user,
      tier,
      priced: priceOrder(lines, tier),
      address,
      payment: { method: 'cod', status: 'cod_pending' },
      status: 'placed',
      note: 'Order placed (Cash on Delivery)',
    });
    decrementStock(tx, db, items);
    tx.create(ref, order);
    return order;
  });
}

/**
 * Razorpay step 1: price the cart (no stock change yet) and reserve an order id.
 * The caller creates the Razorpay order, then persists with `savePendingPaymentOrder`.
 */
export async function preparePrepaidOrder({ user, tier, items, address }: CheckoutParams) {
  const db = adminDb();
  const lines = await loadPricingLines(db, (...refs) => db.getAll(...refs), items, tier);
  const priced = priceOrder(lines, tier);
  const id = ordersCollection(db).doc().id;
  const orderNumber = generateOrderNumber();

  return {
    id,
    orderNumber,
    total: priced.total,
    save: (razorpayOrderId: string) => {
      const order = buildOrder({
        id,
        orderNumber,
        user,
        tier,
        priced,
        address,
        payment: { method: 'razorpay', status: 'pending', razorpayOrderId },
        status: 'pending_payment',
        note: 'Awaiting online payment',
      });
      return ordersCollection(db).doc(id).create(order);
    },
  };
}

function historyEntry(status: OrderStatus, note: string): StatusHistoryEntry {
  return { status, at: Date.now(), note };
}

/**
 * Razorpay step 2 (signature already verified): mark paid + placed and decrement stock.
 * Idempotent — returns `newlyPlaced: false` if the order was already placed.
 */
export async function markOrderPaid(params: {
  orderId: string;
  uid: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
}): Promise<{ order: Order; newlyPlaced: boolean }> {
  const db = adminDb();
  const ref = db.doc(`orders/${params.orderId}`);

  return db.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    const order = snapshot.data() as Order | undefined;
    if (!order || order.userId !== params.uid) throw new HttpError(404, 'Order not found');
    if (order.payment.method !== 'razorpay' || order.payment.razorpayOrderId !== params.razorpayOrderId) {
      throw new HttpError(400, 'razorpay_order_id does not match this order');
    }
    if (order.status !== 'pending_payment') {
      if (order.payment.status === 'paid') return { order, newlyPlaced: false };
      throw new HttpError(409, `Order is ${order.status} and can no longer be paid`);
    }

    decrementStock(tx, db, order.items);
    tx.update(ref, {
      status: 'placed',
      'payment.status': 'paid',
      'payment.razorpayPaymentId': params.razorpayPaymentId,
      statusHistory: FieldValue.arrayUnion(historyEntry('placed', 'Payment received via Razorpay')),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return { order, newlyPlaced: true };
  });
}

/** Razorpay checkout failed/dismissed: cancel the order if it's still awaiting payment. */
export async function markPaymentFailed(params: { orderId: string; uid: string; reason?: string }): Promise<void> {
  const db = adminDb();
  const ref = db.doc(`orders/${params.orderId}`);

  await db.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    const order = snapshot.data() as Order | undefined;
    if (!order || order.userId !== params.uid) throw new HttpError(404, 'Order not found');
    if (order.status !== 'pending_payment') return;

    tx.update(ref, {
      status: 'cancelled',
      'payment.status': 'failed',
      statusHistory: FieldValue.arrayUnion(
        historyEntry('cancelled', params.reason ? `Payment failed: ${params.reason}` : 'Payment failed'),
      ),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}
