/** AI caption + hashtags + marketing image prompt via Groq (OpenAI-compatible, free tier). */
import { env, fetchOk, has } from './env.mjs';

// llama-3.3-70b-versatile was retired by Groq on 16 Aug 2026; gpt-oss-120b is the recommended replacement.
export const captionModel = () => env('GROQ_MODEL', 'openai/gpt-oss-120b');

const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

export function buildMessages(product) {
  return [
    {
      role: 'system',
      content:
        'You are the social media manager of AquaPure, an Indian water-purifier brand. Reply with a JSON object only: ' +
        '{"caption": string, "hashtags": string[], "imagePrompt": string}. ' +
        'caption: 2-4 short lines, warm and benefit-led, 1-3 emojis, mention the price and end with "Order now on the AquaPure app 💧". No hashtags inside the caption. ' +
        'hashtags: 12-18 relevant tags without spaces, always include AquaPure. ' +
        'imagePrompt: one detailed sentence for a photorealistic lifestyle marketing photo featuring exactly this product ' +
        '(for example in a bright modern Indian kitchen or office), natural light, no text, no logos, no people\'s faces.',
    },
    {
      role: 'user',
      content: JSON.stringify({
        name: product.name,
        category: product.category,
        price: inr(product.price),
        mrp: inr(product.mrp),
        highlights: product.features,
        description: product.description,
        productLook: product.imagePrompt,
      }),
    },
  ];
}

/** Parses model output into { caption, hashtags, imagePrompt }; tolerates code fences and stray text. */
export function parseCaptionJson(text) {
  const cleaned = String(text).replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('Model did not return JSON');
  const data = JSON.parse(cleaned.slice(start, end + 1));
  if (typeof data.caption !== 'string' || !data.caption.trim()) throw new Error('JSON has no caption');
  return {
    caption: data.caption.trim(),
    hashtags: normalizeHashtags(data.hashtags),
    imagePrompt: typeof data.imagePrompt === 'string' ? data.imagePrompt.trim() : '',
  };
}

/** "#Clean Water", "cleanwater", "#cleanwater" → "#CleanWater"/"#cleanwater"; dedupes; ensures #AquaPure; max 20. */
export function normalizeHashtags(input) {
  const list = Array.isArray(input) ? input : String(input ?? '').split(/[\s,]+/);
  const seen = new Set();
  const out = [];
  for (const raw of ['AquaPure', ...list]) {
    const tag = String(raw).replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, '');
    if (!tag || seen.has(tag.toLowerCase())) continue;
    seen.add(tag.toLowerCase());
    out.push(`#${tag}`);
  }
  return out.slice(0, 20);
}

export function fallbackCaption(product) {
  return {
    caption: `💧 ${product.name}\n${product.features.slice(0, 2).join(' · ')}\nNow at ${inr(product.price)} (MRP ${inr(product.mrp)}).\nOrder now on the AquaPure app 💧`,
    hashtags: normalizeHashtags(['CleanWater', 'WaterPurifier', 'ROWater', 'HealthyLiving', 'PureWater', 'India', 'SafeDrinkingWater']),
    imagePrompt: `Photorealistic lifestyle photo of a ${product.imagePrompt.replace(/^Professional product photo of an? /i, '').split(',')[0]} in a bright modern Indian kitchen, natural daylight, no text`,
  };
}

/** Returns { caption, hashtags, imagePrompt, model }. Falls back to a template if Groq is unavailable. */
export async function generateCaption(product) {
  if (!has('GROQ_API_KEY')) {
    console.warn('[caption] GROQ_API_KEY missing — using template caption');
    return { ...fallbackCaption(product), model: 'template' };
  }
  const model = captionModel();
  const body = { model, messages: buildMessages(product), temperature: 0.8, response_format: { type: 'json_object' } };
  if (model.startsWith('openai/gpt-oss')) body.reasoning_effort = 'low';

  const res = await fetchOk(
    'https://api.groq.com/openai/v1/chat/completions',
    { method: 'POST', headers: { Authorization: `Bearer ${env('GROQ_API_KEY')}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    { label: 'Groq' },
  );
  const json = await res.json();
  const parsed = parseCaptionJson(json.choices?.[0]?.message?.content ?? '');
  if (!parsed.imagePrompt) parsed.imagePrompt = fallbackCaption(product).imagePrompt;
  return { ...parsed, model };
}

/** Caption text exactly as published: caption, blank line, hashtags (Instagram allows max 30). */
export const composeCaption = ({ caption, hashtags }) => `${caption}\n\n${hashtags.slice(0, 30).join(' ')}`.slice(0, 2200);
