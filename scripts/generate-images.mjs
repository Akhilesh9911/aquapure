/**
 * Generates an AI product photo for every product without an image, uploads it to Cloudinary and saves
 * the URL back into data/products.json (resumable: it saves after each image).
 *
 *   npm run images                      # all missing
 *   npm run images -- --only id1,id2    # specific products
 *   npm run images -- --force           # regenerate everything
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { cloudinaryConfigured, uploadImage } from '../automation/lib/cloudinary.mjs';
import { env, sleep } from '../automation/lib/env.mjs';
import { generateImage } from '../automation/lib/images.mjs';

const file = new URL('./data/products.json', import.meta.url);
const products = JSON.parse(readFileSync(file, 'utf8'));
const args = process.argv.slice(2);
const force = args.includes('--force');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;

if (!cloudinaryConfigured()) throw new Error('Set CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET in scripts/.env');

const todo = products.filter((p) => (only ? only.includes(p.id) : force || !p.imageUrl));
console.log(`Generating ${todo.length} image(s)…`);

let done = 0;
for (const product of todo) {
  try {
    const { buffer, provider } = await generateImage(product.imagePrompt, { seed: 1000 + products.indexOf(product) });
    const { secureUrl } = await uploadImage(buffer, { folder: 'aquapure/products', publicId: product.id });
    product.imageUrl = secureUrl;
    writeFileSync(file, JSON.stringify(products, null, 2) + '\n');
    console.log(`✔ [${++done}/${todo.length}] ${product.name} (${provider})`);
    if (provider === 'pollinations') await sleep(16_000); // anonymous tier: ~1 request / 15 s
  } catch (error) {
    console.error(`✘ ${product.name}: ${error.message}`);
  }
}
console.log(`Done. ${products.filter((p) => p.imageUrl).length}/${products.length} products have images. Now run: npm run seed`);
