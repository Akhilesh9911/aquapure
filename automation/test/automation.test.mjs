import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { normalizeHashtags, parseCaptionJson } from '../lib/caption.mjs';
import { signParams } from '../lib/cloudinary.mjs';
import { pickNextProduct } from '../lib/pick.mjs';

test('cloudinary signature signs sorted params + secret', () => {
  // Example from Cloudinary docs: timestamp + public_id signed with a secret.
  const params = { timestamp: 1315060510, public_id: 'sample' };
  const expected = createHash('sha1').update('public_id=sample&timestamp=1315060510abcd').digest('hex');
  assert.equal(signParams(params, 'abcd'), expected);
  assert.equal(signParams({ ...params, empty: '' }, 'abcd'), expected, 'empty params are ignored');
});

test('picker prefers never-posted, then oldest, and respects PRODUCT_ID', () => {
  const products = [
    { id: 'b', active: true, lastPostedAt: 2000 },
    { id: 'a', active: true, lastPostedAt: 1000 },
    { id: 'c', active: true },
    { id: 'd', active: false },
  ];
  assert.equal(pickNextProduct(products).id, 'c');
  assert.equal(pickNextProduct(products.filter((p) => p.id !== 'c')).id, 'a');
  assert.equal(pickNextProduct(products, { productId: 'b' }).id, 'b');
  assert.throws(() => pickNextProduct(products, { productId: 'zzz' }));
});

test('caption JSON parsing survives code fences and stray text', () => {
  const raw = 'Here you go:\n```json\n{"caption":" Hello 💧 ","hashtags":["clean water","#RO"],"imagePrompt":"a kitchen"}\n```';
  const parsed = parseCaptionJson(raw);
  assert.equal(parsed.caption, 'Hello 💧');
  assert.deepEqual(parsed.hashtags, ['#AquaPure', '#cleanwater', '#RO']);
  assert.throws(() => parseCaptionJson('no json here'));
});

test('hashtags are normalised, deduped, capped and always include AquaPure', () => {
  assert.deepEqual(normalizeHashtags('#aquapure, water  #Water'), ['#AquaPure', '#water']);
  assert.equal(normalizeHashtags(Array.from({ length: 40 }, (_, i) => `t${i}`)).length, 20);
});
