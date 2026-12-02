import { after } from 'next/server';
import { parseCheckoutRequest } from '@/lib/core/checkout-input';
import { resolvePricingTier } from '@/lib/core/pricing';
import { requireUser } from '@/lib/server/auth';
import { apiRoute, readJson } from '@/lib/server/http';
import { notifyOrderPlaced } from '@/lib/server/notify';
import { placeCodOrder, preparePrepaidOrder } from '@/lib/server/orders';
import { createRazorpayOrder, requireRazorpay } from '@/lib/server/razorpay';
import type { CheckoutResponse } from '@/lib/types';

export const POST = apiRoute(async (req) => {
  const { profile } = await requireUser(req);
  const { items, address, paymentMethod } = parseCheckoutRequest(await readJson(req));
  const params = { user: profile, tier: resolvePricingTier(profile), items, address };

  if (paymentMethod === 'cod') {
    const order = await placeCodOrder(params);
    after(() => notifyOrderPlaced(profile, order));
    return Response.json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      total: order.total,
    } satisfies CheckoutResponse);
  }

  const { keyId } = requireRazorpay();
  const pending = await preparePrepaidOrder(params);
  const amountPaise = pending.total * 100;
  const razorpayOrder = await createRazorpayOrder({
    amountPaise,
    receipt: pending.orderNumber,
    notes: { orderId: pending.id, orderNumber: pending.orderNumber },
  });
  await pending.save(razorpayOrder.id);

  return Response.json({
    orderId: pending.id,
    orderNumber: pending.orderNumber,
    total: pending.total,
    razorpay: {
      keyId,
      orderId: razorpayOrder.id,
      amount: amountPaise,
      currency: 'INR',
      name: 'AquaPure',
      description: `Order ${pending.orderNumber}`,
      prefill: { name: profile.name ?? '', email: profile.email ?? '', contact: profile.phone ?? '' },
    },
  } satisfies CheckoutResponse);
});
