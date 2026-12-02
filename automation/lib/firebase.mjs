/** firebase-admin initialisation from any of three credential styles. */
import { readFileSync } from 'node:fs';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { env } from './env.mjs';

function credentials() {
  // 1. Whole service-account JSON in one env var (easiest as a GitHub secret).
  const json = env('FIREBASE_SERVICE_ACCOUNT_JSON');
  if (json) return JSON.parse(json);
  // 2. Path to the downloaded JSON file.
  const file = env('GOOGLE_APPLICATION_CREDENTIALS');
  if (file) return JSON.parse(readFileSync(file, 'utf8'));
  // 3. Individual fields (same names the Vercel admin panel uses).
  const projectId = env('FIREBASE_PROJECT_ID');
  const clientEmail = env('FIREBASE_CLIENT_EMAIL');
  const privateKey = env('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n');
  if (projectId && clientEmail && privateKey) return { project_id: projectId, client_email: clientEmail, private_key: privateKey };
  return null;
}

export const firebaseConfigured = () => credentials() !== null;

export function admin() {
  if (!getApps().length) {
    const sa = credentials();
    if (!sa) throw new Error('Firebase credentials missing: set FIREBASE_SERVICE_ACCOUNT_JSON, GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY');
    initializeApp({ credential: cert({ projectId: sa.project_id, clientEmail: sa.client_email, privateKey: sa.private_key }) });
  }
  return { db: getFirestore(), auth: getAuth() };
}

export { FieldValue };
