import 'server-only';
import { HttpError } from '@/lib/errors';
import { adminAuth, adminDb } from '@/lib/server/firebase-admin';
import type { UserProfile } from '@/lib/types';

export interface AuthedUser {
  uid: string;
  profile: UserProfile;
}

/** Verifies `Authorization: Bearer <Firebase ID token>` and loads `users/{uid}`. */
export async function requireUser(req: Request): Promise<AuthedUser> {
  const match = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') ?? '');
  if (!match) throw new HttpError(401, 'Missing bearer token');

  const auth = adminAuth();
  let uid: string;
  try {
    uid = (await auth.verifyIdToken(match[1])).uid;
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }

  const snapshot = await adminDb().doc(`users/${uid}`).get();
  if (!snapshot.exists) throw new HttpError(403, 'User profile not found');
  return { uid, profile: { ...(snapshot.data() as UserProfile), uid } };
}

export async function requireAdmin(req: Request): Promise<AuthedUser> {
  const user = await requireUser(req);
  if (user.profile.role !== 'admin') throw new HttpError(403, 'Admin access required');
  return user;
}

/** Throws 404 rather than 403 so callers can't probe other users' document ids. */
export function assertOwner(resource: { userId: string } | undefined, uid: string, label: string): asserts resource {
  if (!resource || resource.userId !== uid) throw new HttpError(404, `${label} not found`);
}
