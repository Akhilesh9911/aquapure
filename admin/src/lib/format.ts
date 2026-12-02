import type { Address, TimestampLike } from '@/lib/types';

const TIME_ZONE = 'Asia/Kolkata';

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const dateTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

const dateOnly = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export function formatInr(amount: number): string {
  return inr.format(amount);
}

export function toMillis(value: TimestampLike | number | null | undefined): number | null {
  if (value == null) return null;
  return typeof value === 'number' ? value : value.toMillis();
}

export function formatDateTime(value: TimestampLike | number | null | undefined): string {
  const ms = toMillis(value);
  return ms === null ? '—' : dateTime.format(ms);
}

export function formatDate(value: TimestampLike | number | null | undefined): string {
  const ms = toMillis(value);
  return ms === null ? '—' : dateOnly.format(ms);
}

export function formatRelative(value: TimestampLike | number | null | undefined, now = Date.now()): string {
  const ms = toMillis(value);
  if (ms === null) return '—';
  const seconds = Math.round((ms - now) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

/** Midnight today in IST, as epoch ms. */
export function startOfTodayIst(now = Date.now()): number {
  const offset = 5.5 * 60 * 60 * 1000;
  const day = 24 * 60 * 60 * 1000;
  return Math.floor((now + offset) / day) * day - offset;
}

export function formatAddress(address: Address): string {
  return [address.line1, address.line2, address.city, `${address.state} ${address.pincode}`]
    .filter(Boolean)
    .join(', ');
}

/** OpenStreetMap link for an address picked on the app's map, if it has coordinates. */
export function osmUrl(address: Address): string | null {
  if (address.lat === undefined || address.lng === undefined) return null;
  return `https://www.openstreetmap.org/?mlat=${address.lat}&mlon=${address.lng}#map=17/${address.lat}/${address.lng}`;
}
