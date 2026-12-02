/**
 * Instagram Content Publishing API.
 * Default host graph.instagram.com = "Instagram API with Instagram Login" (no Facebook Page needed).
 * Set IG_API_HOST=graph.facebook.com to use the Facebook Login variant with a Page token.
 */
import { env, fetchOk, sleep } from './env.mjs';

const base = () => `https://${env('IG_API_HOST', 'graph.instagram.com')}/${env('IG_API_VERSION', 'v24.0')}`;

async function call(path, { method = 'GET', params = {} } = {}) {
  const url = new URL(`${base()}/${path}`);
  const search = new URLSearchParams({ ...params, access_token: env('IG_ACCESS_TOKEN') });
  const res =
    method === 'GET'
      ? await fetchOk(`${url}?${search}`, {}, { label: `Instagram ${path}` })
      : await fetchOk(url, { method, body: search }, { label: `Instagram ${path}` });
  return res.json();
}

/** Publishes a single image post and returns { mediaId, permalink }. */
export async function publishImage({ imageUrl, caption }) {
  const userId = env('IG_USER_ID');
  if (!userId || !env('IG_ACCESS_TOKEN')) throw new Error('IG_USER_ID and IG_ACCESS_TOKEN are required to publish');

  // 1. Create the media container (Meta downloads the image from the public URL).
  const container = await call(`${userId}/media`, {
    method: 'POST',
    params: { image_url: imageUrl, caption, is_ai_generated: 'true' },
  });

  // 2. Wait until the container is ready.
  for (let attempt = 0; attempt < 20; attempt++) {
    const { status_code: status } = await call(container.id, { params: { fields: 'status_code' } });
    if (status === 'FINISHED') break;
    if (status === 'ERROR' || status === 'EXPIRED') throw new Error(`Instagram container ${status}`);
    await sleep(3000);
  }

  // 3. Publish, then read back the permalink.
  const published = await call(`${userId}/media_publish`, { method: 'POST', params: { creation_id: container.id } });
  const { permalink } = await call(published.id, { params: { fields: 'permalink' } }).catch(() => ({}));
  return { mediaId: published.id, permalink: permalink ?? null };
}
