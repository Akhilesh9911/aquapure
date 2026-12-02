import 'server-only';
import { HttpError } from '@/lib/errors';
import { razorpayEnv } from '@/lib/server/env';

export function requireRazorpay() {
  const config = razorpayEnv();
  if (!config) throw new HttpError(503, 'Online payments are not configured');
  return config;
}

interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
}

/** Creates a Razorpay order via the REST API (amount in paise). */
export async function createRazorpayOrder(params: {
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<RazorpayOrder> {
  const { keyId, keySecret } = requireRazorpay();
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt,
      notes: params.notes,
    }),
  });

  if (!response.ok) {
    console.error('[razorpay] order creation failed', response.status, await response.text());
    throw new HttpError(502, 'Could not start payment. Please try again.');
  }
  return (await response.json()) as RazorpayOrder;
}
