import type { Timestamp } from 'firebase/firestore';
import type { Category, OrderStatus, ServiceStatus, ServiceType } from './types';

const inrFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const inr = (amount: number) => inrFormatter.format(amount);

export const discountPct = (price: number, mrp: number) => (mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0);

export function formatDate(value?: Timestamp | number) {
  if (!value) return '';
  const date = typeof value === 'number' ? new Date(value) : value.toDate();
  return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export const CATEGORY_LABELS: Record<Category, string> = {
  purifier: 'Purifiers',
  dispenser: 'Dispensers',
  pump: 'Pumps',
  filter: 'Filters',
  spare: 'Spares',
};

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  pending_payment: { label: 'Awaiting payment', tone: 'warning' },
  placed: { label: 'Placed', tone: 'info' },
  confirmed: { label: 'Confirmed', tone: 'info' },
  shipped: { label: 'Shipped', tone: 'primary' },
  delivered: { label: 'Delivered', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
};

export const ORDER_FLOW: OrderStatus[] = ['placed', 'confirmed', 'shipped', 'delivered'];

export const SERVICE_STATUS: Record<ServiceStatus, { label: string; tone: Tone }> = {
  open: { label: 'Open', tone: 'warning' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  in_progress: { label: 'In progress', tone: 'primary' },
  completed: { label: 'Completed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
};

export const SERVICE_TYPES: { value: ServiceType; label: string; icon: string }[] = [
  { value: 'installation', label: 'Installation', icon: 'construct-outline' },
  { value: 'repair', label: 'Repair', icon: 'build-outline' },
  { value: 'filter_change', label: 'Filter change', icon: 'funnel-outline' },
  { value: 'amc', label: 'AMC plan', icon: 'shield-checkmark-outline' },
  { value: 'inspection', label: 'Water test', icon: 'water-outline' },
];

export const TIME_SLOTS = ['09:00–11:00', '11:00–13:00', '14:00–16:00', '16:00–18:00'];

export type Tone = 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'neutral';

/** Short reference numbers like SR-261201-4821, matching the server's order numbers. */
export function referenceNumber(prefix: string) {
  const d = new Date();
  const yymmdd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `${prefix}-${yymmdd}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export const formatAddress = (a: { line1: string; line2?: string; city: string; state: string; pincode: string }) =>
  [a.line1, a.line2, `${a.city}, ${a.state} ${a.pincode}`].filter(Boolean).join(', ');
