// Mirrors docs/ARCHITECTURE.md. Money is whole rupees.
import type { Timestamp } from 'firebase/firestore';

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
}

export type Category = 'purifier' | 'dispenser' | 'pump' | 'filter' | 'spare';

export interface Product {
  id: string;
  name: string;
  category: Category;
  brand: string;
  description: string;
  features: string[];
  price: number;
  mrp: number;
  stock: number;
  rating: number;
  reviews: number;
  imageUrl: string;
  warrantyMonths: number;
  active: boolean;
}

export interface DealerPrice {
  productId: string;
  price: number;
  minQty: number;
}

/** A product as the signed-in user should see it (customer or wholesale price). */
export interface PricedProduct extends Product {
  unitPrice: number;
  minQty: number;
}

export type OrderStatus = 'pending_payment' | 'placed' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  role: 'customer' | 'dealer';
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  shipping: number;
  total: number;
  address: Address;
  payment: {
    method: 'razorpay' | 'cod';
    status: 'pending' | 'paid' | 'failed' | 'cod_pending';
    razorpayPaymentId?: string;
  };
  status: OrderStatus;
  statusHistory: { status: string; at: number; note?: string }[];
  createdAt?: Timestamp;
}

export type ServiceType = 'installation' | 'repair' | 'filter_change' | 'amc' | 'inspection';
export type ServiceStatus = 'open' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

export interface ServiceRequest {
  id: string;
  ticketNumber: string;
  userId: string;
  type: ServiceType;
  productName: string;
  preferredDate: string;
  timeSlot: string;
  address: Address;
  notes?: string;
  status: ServiceStatus;
  technician?: string;
  adminNote?: string;
  createdAt?: Timestamp;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type: 'order' | 'service' | 'dealer' | 'promo';
  refId?: string;
  read: boolean;
  createdAt?: Timestamp;
}

export interface CheckoutResponse {
  orderId: string;
  orderNumber: string;
  total: number;
  razorpay?: {
    keyId: string;
    orderId: string;
    amount: number;
    currency: 'INR';
    name: string;
    description: string;
    prefill: { name: string; email: string; contact: string };
  };
}
