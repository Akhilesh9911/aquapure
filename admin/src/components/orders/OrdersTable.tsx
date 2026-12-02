'use client';

import { Badge, StatusBadge } from '@/components/ui/Badge';
import { formatDateTime, formatInr } from '@/lib/format';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '@/lib/status';
import type { Order } from '@/lib/types';

export function NewTag() {
  return <span className="rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">NEW</span>;
}

export function OrdersTable({
  orders,
  highlighted,
  onSelect,
}: {
  orders: Order[];
  highlighted: ReadonlySet<string>;
  onSelect: (order: Order) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Order</th>
            <th className="px-4 py-3">Customer</th>
            <th className="px-4 py-3">Items</th>
            <th className="px-4 py-3 text-right">Total</th>
            <th className="px-4 py-3">Payment</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Placed</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {orders.map((order) => {
            const isNew = highlighted.has(order.id);
            return (
              <tr
                key={order.id}
                onClick={() => onSelect(order)}
                className={`cursor-pointer transition hover:bg-brand-50/60 ${isNew ? 'animate-arrive bg-brand-50/40' : ''}`}
              >
                <td className="whitespace-nowrap px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900">{order.orderNumber}</span>
                    {isNew && <NewTag />}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900">{order.userName || '—'}</span>
                    {order.role === 'dealer' && <Badge tone="brand">Dealer</Badge>}
                  </div>
                  <div className="text-xs text-slate-500">{order.userPhone}</div>
                </td>
                <td className="px-4 py-3 text-slate-600">{order.itemCount}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900">
                  {formatInr(order.total)}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium uppercase text-slate-500">{order.payment.method}</span>
                    <StatusBadge status={order.payment.status} meta={PAYMENT_STATUS_META} />
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={order.status} meta={ORDER_STATUS_META} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDateTime(order.createdAt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
