import 'server-only';
import { orderPlacedMessage, serviceCreatedMessage, smsText } from '@/lib/messages';
import { sendEmail } from '@/lib/server/notify/email';
import { writeInbox } from '@/lib/server/notify/inbox';
import { sendPush } from '@/lib/server/notify/push';
import { sendSms } from '@/lib/server/notify/sms';
import type { EmailOrderContext, NotificationPayload } from '@/lib/server/notify/types';
import type { NotifyChannel, NotifyResults, Order, ServiceRequest, UserProfile } from '@/lib/types';

export type { NotificationPayload } from '@/lib/server/notify/types';

/**
 * Delivers a notification: always an inbox entry, plus each requested channel.
 * Channels run in parallel and are best-effort; this never throws.
 */
export async function notifyUser(
  user: UserProfile,
  payload: NotificationPayload,
  channels: readonly NotifyChannel[],
  order?: EmailOrderContext,
): Promise<NotifyResults> {
  const deliveries: Record<NotifyChannel, () => ReturnType<typeof sendPush>> = {
    push: () => sendPush(user, payload),
    email: () => sendEmail(user, payload, order),
    sms: () => sendSms(user.phone, smsText(payload)),
  };

  const unique = [...new Set(channels)];
  const [inbox, ...results] = await Promise.all([
    writeInbox(user.uid, payload),
    ...unique.map((channel) => deliveries[channel]()),
  ]);
  return Object.fromEntries([['inbox', inbox], ...unique.map((channel, i) => [channel, results[i]])]);
}

/** Order placed → push + inbox + email + SMS. */
export function notifyOrderPlaced(user: UserProfile, order: Pick<Order, 'id' | 'orderNumber' | 'total'>) {
  return notifyUser(
    user,
    { ...orderPlacedMessage(order), type: 'order', refId: order.id },
    ['push', 'email', 'sms'],
    { orderNumber: order.orderNumber, total: order.total },
  );
}

/** Service request created → push + inbox + SMS (to the phone on the ticket). */
export function notifyServiceCreated(user: UserProfile, request: ServiceRequest) {
  return notifyUser(
    { ...user, phone: request.userPhone || user.phone },
    { ...serviceCreatedMessage(request), type: 'service', refId: request.id },
    ['push', 'sms'],
  );
}
