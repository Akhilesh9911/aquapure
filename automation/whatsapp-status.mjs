/**
 * BONUS: post the latest Instagram image + caption to WhatsApp Status through a local WAHA instance
 * (https://waha.devlike.pro). Run it daily after post-daily (cron / Task Scheduler / n8n).
 *
 * WAHA Core (free) may only support text statuses; if the image endpoint is rejected we fall back to text.
 * Use a secondary WhatsApp number — unofficial automation can get a number banned.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { env, fetchOk } from './lib/env.mjs';

const waha = env('WAHA_URL', 'http://localhost:3000');
const session = env('WAHA_SESSION', 'default');
const headers = { 'Content-Type': 'application/json', ...(env('WAHA_API_KEY') ? { 'X-Api-Key': env('WAHA_API_KEY') } : {}) };

const outDir = new URL('./out/', import.meta.url);
const latest = readdirSync(outDir).filter((f) => f.endsWith('.txt')).sort().at(-1);
if (!latest) throw new Error('No post found in automation/out — run post-daily first');
const caption = readFileSync(new URL(latest, outDir), 'utf8');
const imageUrl = env('STATUS_IMAGE_URL'); // public Cloudinary URL of today's image (printed by post-daily logs / Firestore)

const send = (path, body) => fetchOk(`${waha}/api/${session}/${path}`, { method: 'POST', headers, body: JSON.stringify(body) }, { label: `WAHA ${path}` });

try {
  if (!imageUrl) throw new Error('STATUS_IMAGE_URL not set');
  await send('status/image', { file: { mimetype: 'image/jpeg', url: imageUrl }, caption });
  console.log('[whatsapp] image status posted');
} catch (error) {
  console.warn(`[whatsapp] image status unavailable (${error.message}) — posting text status`);
  await send('status/text', { text: caption, backgroundColor: '#0B6BCB', font: 1 });
  console.log('[whatsapp] text status posted');
}
