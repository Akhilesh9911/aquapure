/**
 * Daily AI Instagram post for AquaPure.
 *   pick product → AI caption/hashtags → AI image → Cloudinary → Instagram publish → log to Firestore
 *
 * Env flags: DRY_RUN=1 (skip publishing), MOCK=1 (stub every network call), PRODUCT_ID=<id> (force a product).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { FieldValue } from 'firebase-admin/firestore';
import { composeCaption, generateCaption } from './lib/caption.mjs';
import { cloudinaryConfigured, uploadImage } from './lib/cloudinary.mjs';
import { env, flag } from './lib/env.mjs';
import { admin, firebaseConfigured } from './lib/firebase.mjs';
import { generateImage } from './lib/images.mjs';
import { publishImage } from './lib/instagram.mjs';
import { pickNextProduct } from './lib/pick.mjs';

const MOCK = flag('MOCK');
const DRY_RUN = flag('DRY_RUN') || MOCK;
const localCatalog = () => JSON.parse(readFileSync(new URL('../scripts/data/products.json', import.meta.url), 'utf8'));

// 1x1 gray JPEG padded so MOCK output passes the "image too small" guard.
const MOCK_IMAGE = Buffer.concat([
  Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==', 'base64'),
  Buffer.alloc(6000),
]);

async function loadProducts(db) {
  if (db) {
    const snap = await db.collection('products').where('active', '==', true).get();
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  }
  console.warn('[post] Firestore not available — using scripts/data/products.json');
  return localCatalog();
}

async function logPost(db, entry) {
  if (!db) return;
  await db.collection('instagramPosts').add({ ...entry, createdAt: FieldValue.serverTimestamp() });
}

async function main() {
  const useFirestore = !MOCK && firebaseConfigured();
  const db = useFirestore ? admin().db : null;
  if (!db && !DRY_RUN) throw new Error('Firebase credentials are required to publish (they track which product was posted last).');

  const product = pickNextProduct(await loadProducts(db), { productId: env('PRODUCT_ID') });
  console.log(`[post] product: ${product.name} (${product.id})`);

  const ai = MOCK
    ? { caption: `💧 ${product.name}\nPure water, delivered.\nOrder now on the AquaPure app 💧`, hashtags: ['#AquaPure', '#CleanWater'], imagePrompt: 'mock prompt', model: 'mock' }
    : await generateCaption(product);
  const caption = composeCaption(ai);
  console.log(`[post] caption (${ai.model}):\n${caption}\n`);

  const image = MOCK ? { buffer: MOCK_IMAGE, provider: 'mock' } : await generateImage(ai.imagePrompt);
  console.log(`[post] image generated via ${image.provider} (${Math.round(image.buffer.length / 1024)} KB)`);

  const date = new Date().toISOString().slice(0, 10);
  mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
  writeFileSync(new URL(`./out/${date}-${product.id}.jpg`, import.meta.url), image.buffer);
  writeFileSync(new URL(`./out/${date}-${product.id}.txt`, import.meta.url), caption);

  const record = {
    productId: product.id,
    productName: product.name,
    caption: ai.caption,
    hashtags: ai.hashtags,
    imageProvider: image.provider,
    captionModel: ai.model,
  };

  if (DRY_RUN) {
    console.log(`[post] ${MOCK ? 'MOCK' : 'DRY RUN'} complete — nothing was published. Files saved in automation/out/`);
    return;
  }

  try {
    if (!cloudinaryConfigured()) throw new Error('Cloudinary is required: Instagram needs a public image URL');
    const { jpgUrl } = await uploadImage(image.buffer, { folder: 'aquapure/instagram', publicId: `${date}-${product.id}` });
    const { mediaId, permalink } = await publishImage({ imageUrl: jpgUrl, caption });
    console.log(`[post] published ✔ ${permalink ?? mediaId}`);
    await logPost(db, { ...record, imageUrl: jpgUrl, igMediaId: mediaId, permalink, status: 'published' });
    await db.collection('products').doc(product.id).update({ lastPostedAt: FieldValue.serverTimestamp() });
  } catch (error) {
    await logPost(db, { ...record, imageUrl: '', status: 'failed', error: String(error.message).slice(0, 500) }).catch(() => {});
    throw error;
  }
}

main().catch((error) => {
  console.error(`[post] FAILED: ${error.message}`);
  process.exit(1);
});
