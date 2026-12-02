import 'server-only';
import { formatInr } from '@/lib/format';
import { emailjsEnv } from '@/lib/server/env';
import { attempt, sent, skipped } from '@/lib/server/notify/result';
import type { EmailOrderContext, NotificationPayload } from '@/lib/server/notify/types';
import type { ChannelResult, UserProfile } from '@/lib/types';

const EMAILJS_SEND_URL = 'https://api.emailjs.com/api/v1.0/email/send';

/**
 * EmailJS REST send. Requires "Allow EmailJS API for non-browser applications"
 * in the EmailJS account settings; the private key is passed as `accessToken`.
 */
export function sendEmail(
  user: Pick<UserProfile, 'email' | 'name'>,
  payload: NotificationPayload,
  order?: EmailOrderContext,
): Promise<ChannelResult> {
  return attempt('email', async () => {
    const config = emailjsEnv();
    if (!config) return skipped('EmailJS is not configured');
    if (!user.email) return skipped('user has no email');

    const response = await fetch(EMAILJS_SEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: config.serviceId,
        template_id: config.templateId,
        user_id: config.publicKey,
        accessToken: config.privateKey,
        template_params: {
          to_email: user.email,
          to_name: user.name || 'Customer',
          subject: payload.title,
          message: payload.body,
          order_number: order?.orderNumber ?? '',
          total: order ? formatInr(order.total) : '',
        },
      }),
    });
    if (!response.ok) throw new Error(`EmailJS ${response.status}: ${await response.text()}`);
    return sent();
  });
}
