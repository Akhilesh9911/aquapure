import { createHmac, timingSafeEqual } from 'node:crypto';

/** HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, key_secret) as lowercase hex. */
export function computePaymentSignature(orderId: string, paymentId: string, secret: string): string {
  return createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

export function isValidPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret: string;
}): boolean {
  const expected = Buffer.from(computePaymentSignature(params.orderId, params.paymentId, params.secret));
  const received = Buffer.from(params.signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
