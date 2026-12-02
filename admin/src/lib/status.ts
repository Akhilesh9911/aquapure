import type {
  DealerStatus,
  InstagramPostStatus,
  OrderStatus,
  PaymentStatus,
  ServiceStatus,
  ServiceType,
} from '@/lib/types';

/** Visual tone used by <Badge>. */
export type Tone = 'neutral' | 'info' | 'brand' | 'warning' | 'success' | 'danger';

interface StatusMeta {
  label: string;
  tone: Tone;
}

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  pending_payment: { label: 'Awaiting payment', tone: 'warning' },
  placed: { label: 'Placed', tone: 'info' },
  confirmed: { label: 'Confirmed', tone: 'brand' },
  shipped: { label: 'Shipped', tone: 'brand' },
  delivered: { label: 'Delivered', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
};

/** Status changes an admin may make from each order status. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ['cancelled'],
  placed: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

/** Statuses whose stock has been decremented (cancelling them restocks). */
export const STOCK_HOLDING_STATUSES: OrderStatus[] = ['placed', 'confirmed'];

export const PAYMENT_STATUS_META: Record<PaymentStatus, StatusMeta> = {
  pending: { label: 'Pending', tone: 'warning' },
  paid: { label: 'Paid', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  cod_pending: { label: 'COD due', tone: 'neutral' },
};

export const SERVICE_STATUS_META: Record<ServiceStatus, StatusMeta> = {
  open: { label: 'Open', tone: 'warning' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  in_progress: { label: 'In progress', tone: 'brand' },
  completed: { label: 'Completed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
};

export const SERVICE_TRANSITIONS: Record<ServiceStatus, ServiceStatus[]> = {
  open: ['scheduled', 'cancelled'],
  scheduled: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export const OPEN_SERVICE_STATUSES: ServiceStatus[] = ['open', 'scheduled', 'in_progress'];

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  installation: 'Installation',
  repair: 'Repair',
  filter_change: 'Filter change',
  amc: 'AMC visit',
  inspection: 'Inspection',
};

export const DEALER_STATUS_META: Record<DealerStatus, StatusMeta> = {
  pending: { label: 'Pending', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

export const INSTAGRAM_STATUS_META: Record<InstagramPostStatus, StatusMeta> = {
  published: { label: 'Published', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  dry_run: { label: 'Dry run', tone: 'neutral' },
};

/** Revenue counts placed (not cancelled / unpaid) orders that are paid online or COD. */
export function isRevenueOrder(order: { status: OrderStatus; payment: { status: PaymentStatus } }): boolean {
  return (
    order.status !== 'pending_payment' &&
    order.status !== 'cancelled' &&
    (order.payment.status === 'paid' || order.payment.status === 'cod_pending')
  );
}
