/**
 * Seeds Firestore with the catalog + wholesale prices and creates demo accounts.
 *   npm run seed                      # everything
 *   npm run seed -- --products-only
 *   npm run seed -- --users-only
 */
import { readFileSync } from 'node:fs';
import { FieldValue } from 'firebase-admin/firestore';
import { env } from '../automation/lib/env.mjs';
import { admin } from '../automation/lib/firebase.mjs';

const args = process.argv.slice(2);
const doProducts = !args.includes('--users-only');
const doUsers = !args.includes('--products-only');
const { db, auth } = admin();
const products = JSON.parse(readFileSync(new URL('./data/products.json', import.meta.url), 'utf8'));

async function seedProducts() {
  const missing = products.filter((p) => !p.imageUrl).length;
  if (missing) console.warn(`⚠ ${missing} products have no imageUrl yet — run "npm run images" first for a polished catalog.`);

  for (let i = 0; i < products.length; i += 200) {
    const batch = db.batch();
    for (const { dealer, ...p } of products.slice(i, i + 200)) {
      batch.set(db.doc(`products/${p.id}`), { ...p, createdAt: FieldValue.serverTimestamp() }, { merge: true });
      batch.set(db.doc(`dealerPrices/${p.id}`), { productId: p.id, price: dealer.price, minQty: dealer.minQty });
    }
    await batch.commit();
  }
  console.log(`✔ ${products.length} products + dealer prices`);
}

const password = env('DEMO_PASSWORD', 'Demo@1234');
const demoUsers = [
  { email: 'admin@aquapure.demo', name: 'AquaPure Admin', role: 'admin', phone: '+919800000001' },
  { email: 'customer@aquapure.demo', name: 'Demo Customer', role: 'customer', phone: '+919800000002' },
  { email: 'dealer@aquapure.demo', name: 'Demo Dealer', role: 'dealer', dealerStatus: 'approved', businessName: 'Blue Drop Traders', city: 'Pune', gstin: '27ABCDE1234F1Z5', phone: '+919800000003' },
  { email: 'newdealer@aquapure.demo', name: 'New Dealer', role: 'dealer', dealerStatus: 'pending', businessName: 'Crystal Aqua Services', city: 'Jaipur', gstin: '08PQRSX5678L1Z2', phone: '+919800000004' },
];

async function seedUsers() {
  for (const u of demoUsers) {
    let record;
    try {
      record = await auth.getUserByEmail(u.email);
    } catch {
      record = await auth.createUser({ email: u.email, password, displayName: u.name });
    }
    await db.doc(`users/${record.uid}`).set(
      {
        ...u,
        uid: record.uid,
        referralCode: 'AQ' + record.uid.slice(0, 4).toUpperCase(),
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    console.log(`✔ ${u.role.padEnd(8)} ${u.email}`);
  }
  console.log(`  password for all demo accounts: ${password}`);
}

if (doProducts) await seedProducts();
if (doUsers) await seedUsers();
