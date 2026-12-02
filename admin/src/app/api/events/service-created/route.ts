import { after } from 'next/server';
import { asObject, requiredString } from '@/lib/core/json';
import { assertOwner, requireUser } from '@/lib/server/auth';
import { adminDb } from '@/lib/server/firebase-admin';
import { apiRoute, readJson } from '@/lib/server/http';
import { notifyServiceCreated } from '@/lib/server/notify';
import type { ServiceRequest } from '@/lib/types';

export const POST = apiRoute(async (req) => {
  const { uid, profile } = await requireUser(req);
  const requestId = requiredString(asObject(await readJson(req)), 'requestId');

  const snapshot = await adminDb().doc(`serviceRequests/${requestId}`).get();
  const data = snapshot.data() as ServiceRequest | undefined;
  assertOwner(data, uid, 'Service request');

  after(() => notifyServiceCreated(profile, { ...data, id: snapshot.id }));
  return Response.json({ ok: true });
});
