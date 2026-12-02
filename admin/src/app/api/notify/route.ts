import { asObject, oneOf, optionalString, requiredString } from '@/lib/core/json';
import { HttpError } from '@/lib/errors';
import { requireAdmin } from '@/lib/server/auth';
import { adminDb } from '@/lib/server/firebase-admin';
import { apiRoute, readJson } from '@/lib/server/http';
import { notifyUser } from '@/lib/server/notify';
import type { NotificationType, NotifyChannel, Order, UserProfile } from '@/lib/types';

const TYPES: readonly NotificationType[] = ['order', 'service', 'dealer', 'promo'];
const CHANNELS: readonly NotifyChannel[] = ['push', 'email', 'sms'];
/** Used when the request omits `channels`. */
const DEFAULT_CHANNELS: NotifyChannel[] = ['push'];

function parseChannels(value: unknown): NotifyChannel[] {
  if (value === undefined) return DEFAULT_CHANNELS;
  if (!Array.isArray(value) || !value.every((c) => CHANNELS.includes(c))) {
    throw new HttpError(400, `channels must be an array of: ${CHANNELS.join(', ')}`);
  }
  return value;
}

/** Order emails include the order number and total when `refId` points at an order. */
async function orderEmailContext(type: NotificationType, refId: string | undefined) {
  if (type !== 'order' || !refId) return undefined;
  const order = (await adminDb().doc(`orders/${refId}`).get()).data() as Order | undefined;
  return order ? { orderNumber: order.orderNumber, total: order.total } : undefined;
}

export const POST = apiRoute(async (req) => {
  await requireAdmin(req);
  const body = asObject(await readJson(req));
  const userId = requiredString(body, 'userId');
  const type = oneOf(body, 'type', TYPES);
  const refId = optionalString(body, 'refId', 200);
  const payload = {
    title: requiredString(body, 'title').slice(0, 120),
    body: requiredString(body, 'body').slice(0, 1000),
    type,
    ...(refId ? { refId } : {}),
  };
  const channels = parseChannels(body.channels);

  const snapshot = await adminDb().doc(`users/${userId}`).get();
  if (!snapshot.exists) throw new HttpError(404, 'User not found');
  const user = { ...(snapshot.data() as UserProfile), uid: userId };

  const results = await notifyUser(user, payload, channels, await orderEmailContext(type, refId));
  return Response.json({ ok: true, results });
});
