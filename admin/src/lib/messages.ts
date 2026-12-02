import { formatInr } from '@/lib/format';
import type { DealerStatus, Order, OrderStatus, ServiceRequest, ServiceStatus } from '@/lib/types';
import { SERVICE_TYPE_LABELS } from '@/lib/status';

/** Customer-facing notification copy, shared by the server routes and the admin UI. */
export interface MessageCopy {
  title: string;
  body: string;
}

type OrderRef = Pick<Order, 'orderNumber' | 'total'>;
type TicketRef = Pick<ServiceRequest, 'ticketNumber' | 'type' | 'preferredDate' | 'timeSlot'>;

export function orderPlacedMessage(order: OrderRef): MessageCopy {
  return {
    title: 'Order confirmed',
    body: `Order ${order.orderNumber} confirmed — ${formatInr(order.total)}. We'll notify you when it ships.`,
  };
}

const ORDER_STATUS_COPY: Partial<Record<OrderStatus, (orderNumber: string) => MessageCopy>> = {
  confirmed: (n) => ({ title: 'Order confirmed', body: `Your order ${n} has been confirmed and is being packed.` }),
  shipped: (n) => ({ title: 'Order shipped', body: `Good news! Your order ${n} is on its way.` }),
  delivered: (n) => ({ title: 'Order delivered', body: `Your order ${n} has been delivered. Enjoy pure water!` }),
  cancelled: (n) => ({ title: 'Order cancelled', body: `Your order ${n} has been cancelled.` }),
};

export function orderStatusMessage(orderNumber: string, status: OrderStatus): MessageCopy {
  return (
    ORDER_STATUS_COPY[status]?.(orderNumber) ?? {
      title: 'Order update',
      body: `Your order ${orderNumber} is now ${status.replace('_', ' ')}.`,
    }
  );
}

export function dealerStatusMessage(status: Exclude<DealerStatus, 'pending'>): MessageCopy {
  return status === 'approved'
    ? {
        title: 'Dealer account approved',
        body: 'Your AquaPure dealer account is approved. Wholesale prices are now unlocked in the app.',
      }
    : {
        title: 'Dealer application update',
        body: 'Your AquaPure dealer application was not approved. Contact support for details.',
      };
}

export function serviceCreatedMessage(ticket: TicketRef): MessageCopy {
  return {
    title: 'Service request received',
    body: `Ticket ${ticket.ticketNumber}: ${SERVICE_TYPE_LABELS[ticket.type]} on ${ticket.preferredDate} (${ticket.timeSlot}). We'll confirm a technician shortly.`,
  };
}

const SERVICE_STATUS_COPY: Record<ServiceStatus, string> = {
  open: 'is open',
  scheduled: 'has been scheduled',
  in_progress: 'is in progress',
  completed: 'has been completed',
  cancelled: 'has been cancelled',
};

export function serviceStatusMessage(
  ticket: Pick<ServiceRequest, 'ticketNumber' | 'technician'>,
  status: ServiceStatus,
): MessageCopy {
  const technician = ticket.technician && status === 'scheduled' ? ` Technician: ${ticket.technician}.` : '';
  return {
    title: 'Service request update',
    body: `Your service ticket ${ticket.ticketNumber} ${SERVICE_STATUS_COPY[status]}.${technician}`,
  };
}

/** SMS copy is the notification body prefixed with the brand (SMS has no title). */
export function smsText(message: MessageCopy): string {
  return `AquaPure: ${message.body}`;
}
