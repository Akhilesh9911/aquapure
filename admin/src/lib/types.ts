/**
 * Firestore schema types — mirrors docs/ARCHITECTURE.md exactly.
 * Money is whole rupees. Timestamps are Firestore Timestamps; `TimestampLike`
 * is the structural subset shared by the client and admin SDKs.
 */

export interface TimestampLike {
  toMillis(): number;
  toDate(): Date;
}

export type Role = 'customer' | 'dealer' | 'admin';
export type DealerStatus = 'pending' | 'approved' | 'rejected';

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  lat?: number;
  lng?: number;
  label?: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  dealerStatus?: DealerStatus;
  businessName?: string;
  gstin?: string;
  city?: string;
  address?: Address;
  fcmToken?: string;
  referralCode?: string;
  createdAt: TimestampLike;
  updatedAt?: TimestampLike;
}

export const PRODUCT_CATEGORIES = ['purifier', 'dispenser', 'pump', 'filter', 'spare'] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: ProductCategory;
  brand: string;
  description: string;
  features: string[];
  price: number;
  mrp: number;
  stock: number;
  rating: number;
  reviews: number;
  imageUrl: string;
  imagePrompt: string;
  warrantyMonths: number;
  active: boolean;
  lastPostedAt?: TimestampLike;
  createdAt: TimestampLike;
}

export interface DealerPrice {
  productId: string;
  price: number;
  minQty: number;
}

/** Pricing tier recorded on an order. */
export type PricingTier = 'customer' | 'dealer';

export type PaymentMethod = 'razorpay' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cod_pending';

export const ORDER_STATUSES = [
  'pending_payment',
  'placed',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderItem {
  productId: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
}

export interface StatusHistoryEntry {
  status: string;
  /** epoch milliseconds */
  at: number;
  note?: string;
}

export interface OrderPayment {
  method: PaymentMethod;
  status: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  role: PricingTier;
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  shipping: number;
  total: number;
  address: Address;
  payment: OrderPayment;
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export const SERVICE_TYPES = ['installation', 'repair', 'filter_change', 'amc', 'inspection'] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export const SERVICE_STATUSES = ['open', 'scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type ServiceStatus = (typeof SERVICE_STATUSES)[number];

export interface ServiceRequest {
  id: string;
  ticketNumber: string;
  userId: string;
  userName: string;
  userPhone: string;
  type: ServiceType;
  productName: string;
  /** YYYY-MM-DD */
  preferredDate: string;
  /** e.g. "10:00–12:00" */
  timeSlot: string;
  address: Address;
  notes?: string;
  status: ServiceStatus;
  technician?: string;
  adminNote?: string;
  createdAt: TimestampLike;
  updatedAt: TimestampLike;
}

export type NotificationType = 'order' | 'service' | 'dealer' | 'promo';

export interface InboxNotification {
  title: string;
  body: string;
  type: NotificationType;
  refId?: string;
  read: boolean;
  createdAt: TimestampLike;
}

export type InstagramPostStatus = 'published' | 'failed' | 'dry_run';

export interface InstagramPost {
  id: string;
  productId: string;
  productName: string;
  caption: string;
  hashtags: string[];
  imageUrl: string;
  imageProvider: string;
  captionModel: string;
  igMediaId?: string;
  permalink?: string;
  status: InstagramPostStatus;
  error?: string;
  createdAt: TimestampLike;
}

// ---------- Server API contract ----------

export type NotifyChannel = 'push' | 'email' | 'sms';

export interface CheckoutLineInput {
  productId: string;
  qty: number;
}

export interface CheckoutRequest {
  items: CheckoutLineInput[];
  address: Address;
  paymentMethod: PaymentMethod;
}

export interface RazorpayCheckoutOptions {
  keyId: string;
  orderId: string;
  /** paise */
  amount: number;
  currency: 'INR';
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
}

export interface CheckoutResponse {
  orderId: string;
  orderNumber: string;
  total: number;
  razorpay?: RazorpayCheckoutOptions;
}

export interface NotifyRequest {
  userId: string;
  title: string;
  body: string;
  type: NotificationType;
  refId?: string;
  channels?: NotifyChannel[];
}

export type ChannelResult =
  | { status: 'sent' }
  | { status: 'skipped'; reason: string }
  | { status: 'failed'; error: string };

export type NotifyResults = Partial<Record<'inbox' | NotifyChannel, ChannelResult>>;
