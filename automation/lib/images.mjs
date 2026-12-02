/**
 * AI image generation with a provider chain (all zero-cost tiers):
 *   1. Cloudflare Workers AI  @cf/black-forest-labs/flux-1-schnell  (10,000 free neurons/day)
 *   2. Hugging Face Inference (small monthly free credits; model configurable)
 *   3. Pollinations legacy endpoint (anonymous, rate-limited)
 * Order comes from IMAGE_PROVIDERS; providers without credentials are skipped.
 */
import { env, fetchOk, has } from './env.mjs';

const providers = {
  cloudflare: {
    available: () => has('CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN'),
    async generate(prompt, { seed }) {
      const model = env('CLOUDFLARE_IMAGE_MODEL', '@cf/black-forest-labs/flux-1-schnell');
      const url = `https://api.cloudflare.com/client/v4/accounts/${env('CLOUDFLARE_ACCOUNT_ID')}/ai/run/${model}`;
      const res = await fetchOk(
        url,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${env('CLOUDFLARE_API_TOKEN')}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, steps: 8, seed }),
        },
        { label: 'Cloudflare Workers AI' },
      );
      const json = await res.json();
      const b64 = json?.result?.image;
      if (!b64) throw new Error(`Cloudflare returned no image: ${JSON.stringify(json).slice(0, 300)}`);
      return Buffer.from(b64, 'base64');
    },
  },

  huggingface: {
    available: () => has('HF_TOKEN'),
    async generate(prompt) {
      const model = env('HF_IMAGE_MODEL', 'stabilityai/stable-diffusion-xl-base-1.0');
      const res = await fetchOk(
        `https://router.huggingface.co/hf-inference/models/${model}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${env('HF_TOKEN')}`, 'Content-Type': 'application/json', Accept: 'image/png' },
          body: JSON.stringify({ inputs: prompt }),
        },
        { label: 'Hugging Face' },
      );
      return Buffer.from(await res.arrayBuffer());
    },
  },

  pollinations: {
    available: () => true,
    async generate(prompt, { seed }) {
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true&model=flux&seed=${seed}`;
      const res = await fetchOk(url, {}, { label: 'Pollinations', timeoutMs: 180_000 });
      const type = res.headers.get('content-type') ?? '';
      if (!type.startsWith('image/')) throw new Error(`Pollinations returned ${type}`);
      return Buffer.from(await res.arrayBuffer());
    },
  },
};

export const providerOrder = () =>
  env('IMAGE_PROVIDERS', 'cloudflare,huggingface,pollinations')
    .split(',')
    .map((s) => s.trim())
    .filter((name) => providers[name]);

/** Returns { buffer, provider }. Tries each configured provider in order. */
export async function generateImage(prompt, { seed = Math.floor(Math.random() * 1e6) } = {}) {
  const errors = [];
  for (const name of providerOrder()) {
    const provider = providers[name];
    if (!provider.available()) continue;
    try {
      const buffer = await provider.generate(prompt, { seed });
      if (buffer.length < 5_000) throw new Error(`image too small (${buffer.length} bytes)`);
      return { buffer, provider: name };
    } catch (error) {
      errors.push(`${name}: ${error.message}`);
      console.warn(`[image] ${name} failed, trying next provider`);
    }
  }
  throw new Error(`All image providers failed:\n  ${errors.join('\n  ') || 'none configured'}`);
}
