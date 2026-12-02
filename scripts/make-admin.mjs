/** Promotes an existing account to admin: npm run make-admin -- you@example.com */
import { FieldValue } from 'firebase-admin/firestore';
import { admin } from '../automation/lib/firebase.mjs';

const email = process.argv[2];
if (!email) throw new Error('Usage: npm run make-admin -- <email>');
const { db, auth } = admin();
const user = await auth.getUserByEmail(email);
await db.doc(`users/${user.uid}`).set(
  { uid: user.uid, email, name: user.displayName ?? 'Admin', phone: user.phoneNumber ?? '', role: 'admin', createdAt: FieldValue.serverTimestamp() },
  { merge: true },
);
console.log(`✔ ${email} is now an admin`);
