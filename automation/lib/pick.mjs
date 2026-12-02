/** Chooses today's product: active, never posted first, otherwise the one posted longest ago. */
export function pickNextProduct(products, { productId } = {}) {
  if (productId) {
    const forced = products.find((p) => p.id === productId);
    if (!forced) throw new Error(`PRODUCT_ID ${productId} not found`);
    return forced;
  }
  const millis = (p) => (p.lastPostedAt ? (typeof p.lastPostedAt === 'number' ? p.lastPostedAt : p.lastPostedAt.toMillis()) : 0);
  const candidates = products.filter((p) => p.active !== false);
  if (!candidates.length) throw new Error('No active products to post');
  // Stable tie-break on id so runs are deterministic.
  return [...candidates].sort((a, b) => millis(a) - millis(b) || a.id.localeCompare(b.id))[0];
}
