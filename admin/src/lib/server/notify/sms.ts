import 'server-only';
import { textbeeEnv } from '@/lib/server/env';
import { attempt, sent, skipped } from '@/lib/server/notify/result';
import type { ChannelResult } from '@/lib/types';

const TEXTBEE_SEND_URL = 'https://api.textbee.dev/api/v1/gateway/send-sms';

/**
 * TextBee SMS (an Android phone running the TextBee app is the gateway).
 * `deviceId` picks the phone; without it TextBee uses the account's default device.
 */
export function sendSms(phone: string | undefined, message: string): Promise<ChannelResult> {
  return attempt('sms', async () => {
    const config = textbeeEnv();
    if (!config) return skipped('TextBee is not configured');
    if (!phone) return skipped('user has no phone number');

    const response = await fetch(TEXTBEE_SEND_URL, {
      method: 'POST',
      headers: { 'x-api-key': config.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipients: [phone],
        message,
        ...(config.deviceId ? { deviceId: config.deviceId } : {}),
      }),
    });
    if (!response.ok) throw new Error(`TextBee ${response.status}: ${await response.text()}`);
    return sent();
  });
}
