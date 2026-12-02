/** Signed uploads to Cloudinary (free tier) — gives every image a public HTTPS URL. */
import { createHash } from 'node:crypto';
import { env, fetchOk, has } from './env.mjs';

/**
 * Cloudinary signature: SHA-1 of the alphabetically sorted params "k=v&k2=v2" followed by the API secret.
 * (file, api_key, resource_type and cloud_name are not signed.)
 */
export function signParams(params, apiSecret) {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return createHash('sha1').update(toSign + apiSecret).digest('hex');
}

export const cloudinaryConfigured = () => has('CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET');

/** Uploads an image buffer; returns { secureUrl, jpgUrl } where jpgUrl is a 1080px JPEG (Instagram needs JPEG). */
export async function uploadImage(buffer, { folder, publicId }) {
  if (!cloudinaryConfigured()) throw new Error('Cloudinary is not configured (CLOUDINARY_CLOUD_NAME / _API_KEY / _API_SECRET)');
  const cloud = env('CLOUDINARY_CLOUD_NAME');
  const params = { folder, overwrite: 'true', public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };

  const form = new FormData();
  form.append('file', `data:image/jpeg;base64,${buffer.toString('base64')}`);
  form.append('api_key', env('CLOUDINARY_API_KEY'));
  form.append('signature', signParams(params, env('CLOUDINARY_API_SECRET')));
  for (const [k, v] of Object.entries(params)) form.append(k, String(v));

  const res = await fetchOk(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: form }, { label: 'Cloudinary upload' });
  const json = await res.json();
  return {
    secureUrl: json.secure_url,
    jpgUrl: `https://res.cloudinary.com/${cloud}/image/upload/c_fill,w_1080,h_1080,q_auto,f_jpg/v${json.version}/${json.public_id}.jpg`,
  };
}
