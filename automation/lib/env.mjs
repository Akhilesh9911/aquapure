/** Tiny env helpers shared by the automation and the scripts. */
export const env = (name, fallback = undefined) => {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
};

export const has = (...names) => names.every((n) => Boolean(env(n)));

export const flag = (name) => ['1', 'true', 'yes'].includes(String(env(name, '')).toLowerCase());

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** fetch with a timeout and a readable error that includes the response body. */
export async function fetchOk(url, init = {}, { timeoutMs = 90_000, label = url } = {}) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`${label} failed: HTTP ${res.status} ${body.slice(0, 400)}`);
  }
  return res;
}
