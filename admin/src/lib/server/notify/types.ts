import type { NotificationType } from '@/lib/types';

export interface NotificationPayload {
  title: string;
  body: string;
  type: NotificationType;
  refId?: string;
}

/** Extra template fields for order emails. */
export interface EmailOrderContext {
  orderNumber: string;
  total: number;
}
