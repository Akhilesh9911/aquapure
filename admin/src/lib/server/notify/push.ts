import 'server-only';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, adminMessaging } from '@/lib/server/firebase-admin';
import { attempt, sent, skipped } from '@/lib/server/notify/result';
import type { NotificationPayload } from '@/lib/server/notify/types';
import type { ChannelResult, UserProfile } from '@/lib/types';

const STALE_TOKEN_CODES = ['registration-token-not-registered', 'invalid-registration-token'];

function isStaleTokenError(error: unknown): boolean {
  const code = (error as { code?: unknown })?.code;
  return typeof code === 'string' && STALE_TOKEN_CODES.some((suffix) => code.endsWith(suffix));
}

/** FCM push to the user's native device token; clears the token if FCM says it's dead. */
export function sendPush(user: Pick<UserProfile, 'uid' | 'fcmToken'>, payload: NotificationPayload): Promise<ChannelResult> {
  return attempt('push', async () => {
    if (!user.fcmToken) return skipped('user has no fcmToken');

    try {
      await adminMessaging().send({
        token: user.fcmToken,
        notification: { title: payload.title, body: payload.body },
        data: { type: payload.type, refId: payload.refId ?? '' },
        android: { priority: 'high', notification: { channelId: 'default' } },
      });
      return sent();
    } catch (error) {
      if (isStaleTokenError(error)) {
        await adminDb().doc(`users/${user.uid}`).update({ fcmToken: FieldValue.delete() });
      }
      throw error;
    }
  });
}
