import 'server-only';
import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { HttpError } from '@/lib/errors';
import { firebaseAdminEnv } from '@/lib/server/env';

/** Lazily initialised on first use so `next build` never needs credentials. */
function adminApp(): App {
  if (getApps().length > 0) return getApp();

  const credentials = firebaseAdminEnv();
  if (!credentials) throw new HttpError(503, 'Server is not configured (Firebase Admin credentials missing)');
  return initializeApp({ credential: cert(credentials), projectId: credentials.projectId });
}

export const adminAuth = () => getAuth(adminApp());
export const adminDb = () => getFirestore(adminApp());
export const adminMessaging = () => getMessaging(adminApp());
