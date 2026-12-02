import { asObject, optionalString, requiredString } from '@/lib/core/json';
import { requireUser } from '@/lib/server/auth';
import { apiRoute, readJson } from '@/lib/server/http';
import { markPaymentFailed } from '@/lib/server/orders';

export const POST = apiRoute(async (req) => {
  const { uid } = await requireUser(req);
  const body = asObject(await readJson(req));

  await markPaymentFailed({
    orderId: requiredString(body, 'orderId'),
    uid,
    reason: optionalString(body, 'reason', 200),
  });
  return Response.json({ ok: true });
});
