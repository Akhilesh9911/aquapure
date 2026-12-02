const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** YYMMDD in India Standard Time (orders are dated the way customers see them). */
export function istDateStamp(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const yy = String(ist.getUTCFullYear() % 100).padStart(2, '0');
  const mm = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(ist.getUTCDate()).padStart(2, '0');
  return `${yy}${mm}${dd}`;
}

/** "AQ-YYMMDD-NNNN" with a random 4-digit suffix. */
export function generateOrderNumber(date = new Date(), random = Math.random): string {
  const suffix = String(Math.floor(random() * 10_000)).padStart(4, '0');
  return `AQ-${istDateStamp(date)}-${suffix}`;
}
