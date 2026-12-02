import type { User } from 'firebase/auth';
import {
  arrayUnion,
  doc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { STOCK_HOLDING_STATUSES } from '@/lib/status';
import type {
  DealerPrice,
  DealerStatus,
  NotifyRequest,
  NotifyResults,
  Order,
  OrderStatus,
  Product,
  ServiceRequest,
  StatusHistoryEntry,
} from '@/lib/types';

/** Admin writes (allowed by firestore.rules for role 'admin') and the /api/notify call. */

export async function updateOrderStatus(db: Firestore, order: Order, status: OrderStatus, note?: string) {
  const entry: StatusHistoryEntry = { status, at: Date.now(), ...(note ? { note } : {}) };
  const batch = writeBatch(db);

  batch.update(doc(db, 'orders', order.id), {
    status,
    statusHistory: arrayUnion(entry),
    updatedAt: serverTimestamp(),
    // Cash is collected on delivery.
    ...(status === 'delivered' && order.payment.method === 'cod' ? { 'payment.status': 'paid' } : {}),
  });

  if (status === 'cancelled' && STOCK_HOLDING_STATUSES.includes(order.status)) {
    for (const item of order.items) {
      batch.update(doc(db, 'products', item.productId), { stock: increment(item.qty) });
    }
  }
  await batch.commit();
}

export function setDealerStatus(db: Firestore, uid: string, dealerStatus: DealerStatus) {
  return updateDoc(doc(db, 'users', uid), { dealerStatus, updatedAt: serverTimestamp() });
}

export type ServiceUpdate = Partial<Pick<ServiceRequest, 'status' | 'technician' | 'adminNote'>>;

export function updateServiceRequest(db: Firestore, id: string, patch: ServiceUpdate) {
  return updateDoc(doc(db, 'serviceRequests', id), { ...patch, updatedAt: serverTimestamp() });
}

export type ProductUpdate = Partial<Pick<Product, 'price' | 'mrp' | 'stock' | 'active'>>;

export function updateProduct(db: Firestore, id: string, patch: ProductUpdate) {
  return updateDoc(doc(db, 'products', id), patch);
}

export function saveDealerPrice(db: Firestore, price: DealerPrice) {
  return setDoc(doc(db, 'dealerPrices', price.productId), price);
}

/** Calls the admin-only notification API with the signed-in admin's ID token. */
export async function sendNotification(user: User, request: NotifyRequest): Promise<NotifyResults> {
  const response = await fetch('/api/notify', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  const body = (await response.json().catch(() => ({}))) as { results?: NotifyResults; error?: string };
  if (!response.ok) throw new Error(body.error ?? `Notification failed (${response.status})`);
  return body.results ?? {};
}

/** One-line summary of per-channel results, for toasts. */
export function describeResults(results: NotifyResults): string {
  return Object.entries(results)
    .map(([channel, result]) => `${channel}: ${result?.status}`)
    .join(' · ');
}
