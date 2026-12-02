import { auth } from './firebase';
import type { Address, CheckoutResponse } from './types';

const BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL ?? '').replace(/\/$/, '');

/** Calls an AquaPure server route with the user's Firebase ID token. */
async function post<T>(path: string, body: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in again.');
  if (!BASE_URL) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set.');

  const token = await user.getIdToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  checkout: (input: { items: { productId: string; qty: number }[]; address: Address; paymentMethod: 'razorpay' | 'cod' }) =>
    post<CheckoutResponse>('/api/checkout', input),

  verifyPayment: (input: {
    orderId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => post<{ ok: true; status: 'placed' }>('/api/payments/verify', input),

  paymentFailed: (orderId: string, reason?: string) => post<{ ok: true }>('/api/payments/failed', { orderId, reason }),

  serviceCreated: (requestId: string) => post<{ ok: true }>('/api/events/service-created', { requestId }),
};
