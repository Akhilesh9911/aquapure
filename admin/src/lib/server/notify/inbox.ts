import 'server-only';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/server/firebase-admin';
import { attempt, sent } from '@/lib/server/notify/result';
import type { NotificationPayload } from '@/lib/server/notify/types';
import type { ChannelResult } from '@/lib/types';

/** Writes `users/{uid}/notifications/{id}` — the in-app inbox. */
export function writeInbox(uid: string, payload: NotificationPayload): Promise<ChannelResult> {
  return attempt('inbox', async () => {
    await adminDb()
      .collection(`users/${uid}/notifications`)
      .add({
        title: payload.title,
        body: payload.body,
        type: payload.type,
        ...(payload.refId ? { refId: payload.refId } : {}),
        read: false,
        createdAt: FieldValue.serverTimestamp(),
      });
    return sent();
  });
}
