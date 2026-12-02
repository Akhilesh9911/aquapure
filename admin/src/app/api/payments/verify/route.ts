import { after } from 'next/server';
import { asObject, requiredString } from '@/lib/core/json';
import { isValidPaymentSignature } from '@/lib/core/razorpay-signature';
import { HttpError } from '@/lib/errors';
import { requireUser } from '@/lib/server/auth';
import { apiRoute, readJson } from '@/lib/server/http';
import { notifyOrderPlaced } from '@/lib/server/notify';
import { markOrderPaid } from '@/lib/server/orders';
import { requireRazorpay } from '@/lib/server/razorpay';

export const POST = apiRoute(async (req) => {
  const { uid, profile } = await requireUser(req);
  const body = asObject(await readJson(req));
  const orderId = requiredString(body, 'orderId');
  const razorpayOrderId = requiredString(body, 'razorpay_order_id');
  const razorpayPaymentId = requiredString(body, 'razorpay_payment_id');
  const signature = requiredString(body, 'razorpay_signature');

  const { keySecret } = requireRazorpay();
  const valid = isValidPaymentSignature({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature,
    secret: keySecret,
  });
  if (!valid) throw new HttpError(400, 'Invalid payment signature');

  const { order, newlyPlaced } = await markOrderPaid({ orderId, uid, razorpayOrderId, razorpayPaymentId });
  if (newlyPlaced) after(() => notifyOrderPlaced(profile, order));

  return Response.json({ ok: true, status: 'placed' });
});
