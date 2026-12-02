/** Sanity-checks scripts/data/products.json (run: npm run validate). */
import { readFileSync } from 'node:fs';

const products = JSON.parse(readFileSync(new URL('./data/products.json', import.meta.url), 'utf8'));
const required = ['id', 'name', 'slug', 'category', 'brand', 'description', 'features', 'price', 'mrp', 'stock', 'rating', 'reviews', 'warrantyMonths', 'active', 'imagePrompt', 'dealer'];
const errors = [];
const ids = new Set();

for (const p of products) {
  for (const key of required) if (p[key] === undefined || p[key] === '') errors.push(`${p.id ?? '?'}: missing ${key}`);
  if (ids.has(p.id)) errors.push(`duplicate id ${p.id}`);
  ids.add(p.id);
  if (!(p.dealer.price < p.price && p.price < p.mrp)) errors.push(`${p.id}: need dealer < price < mrp`);
  if (!p.imagePrompt.toLowerCase().includes('no text')) errors.push(`${p.id}: imagePrompt should forbid text`);
}
const byCategory = Object.groupBy(products, (p) => p.category);
console.log(`${products.length} products`, Object.fromEntries(Object.entries(byCategory).map(([k, v]) => [k, v.length])));
console.log(`${products.filter((p) => p.imageUrl).length} have images`);
if (products.length < 50) errors.push('need at least 50 products');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('catalog OK');
