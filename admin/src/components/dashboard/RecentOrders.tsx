'use client';

import { NewTag } from '@/components/orders/OrdersTable';
import { StatusBadge } from '@/components/ui/Badge';
import { formatInr, formatRelative } from '@/lib/format';
import { ORDER_STATUS_META } from '@/lib/status';
import type { Order } from '@/lib/types';

export function RecentOrders({
  orders,
  highlighted,
  now,
  onSelect,
}: {
  orders: Order[];
  highlighted: ReadonlySet<string>;
  now: number;
  onSelect: (order: Order) => void;
}) {
  return (
    <ul className="divide-y divide-slate-100">
      {orders.map((order) => {
        const isNew = highlighted.has(order.id);
        return (
          <li key={order.id}>
            <button
              type="button"
              onClick={() => onSelect(order)}
              className={`flex w-full items-center gap-4 px-5 py-3 text-left transition hover:bg-brand-50/60 ${isNew ? 'animate-arrive' : ''}`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-900">{order.orderNumber}</span>
                  {isNew && <NewTag />}
                </div>
                <p className="truncate text-sm text-slate-600">
                  {order.userName || 'Customer'} · {order.itemCount} item{order.itemCount === 1 ? '' : 's'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900">{formatInr(order.total)}</p>
                <p className="text-xs text-slate-500">{formatRelative(order.createdAt, now)}</p>
              </div>
              <div className="hidden w-32 justify-end sm:flex">
                <StatusBadge status={order.status} meta={ORDER_STATUS_META} />
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
