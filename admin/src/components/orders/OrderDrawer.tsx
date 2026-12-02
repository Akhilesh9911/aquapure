'use client';

import { useState } from 'react';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AddressBlock, DetailList } from '@/components/ui/Details';
import { Drawer, DrawerSection } from '@/components/ui/Drawer';
import { Input } from '@/components/ui/Fields';
import { useAdminAction } from '@/hooks/useAdminAction';
import { updateOrderStatus } from '@/lib/client/actions';
import { formatDateTime, formatInr } from '@/lib/format';
import { orderStatusMessage } from '@/lib/messages';
import { ORDER_STATUS_META, ORDER_TRANSITIONS, PAYMENT_STATUS_META } from '@/lib/status';
import type { Order, OrderStatus } from '@/lib/types';

const ACTION_LABELS: Partial<Record<OrderStatus, string>> = {
  confirmed: 'Confirm order',
  shipped: 'Mark shipped',
  delivered: 'Mark delivered',
  cancelled: 'Cancel order',
};

function StatusActions({ order }: { order: Order }) {
  const { db, busy, run } = useAdminAction();
  const [note, setNote] = useState('');
  const next = ORDER_TRANSITIONS[order.status];

  if (next.length === 0) {
    return <p className="text-sm text-slate-500">This order is {ORDER_STATUS_META[order.status].label.toLowerCase()}.</p>;
  }

  const change = async (status: OrderStatus) => {
    if (status === 'cancelled' && !window.confirm(`Cancel order ${order.orderNumber}?`)) return;
    const message = orderStatusMessage(order.orderNumber, status);
    const done = await run(status, {
      write: () => updateOrderStatus(db, order, status, note.trim() || undefined),
      success: `${order.orderNumber} → ${ORDER_STATUS_META[status].label}`,
      notify: { userId: order.userId, ...message, type: 'order', refId: order.id, channels: ['push', 'email', 'sms'] },
    });
    if (done) setNote('');
  };

  return (
    <div className="space-y-3">
      <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional note for status history" />
      <div className="flex flex-wrap gap-2">
        {next.map((status) => (
          <Button
            key={status}
            variant={status === 'cancelled' ? 'danger' : 'primary'}
            loading={busy === status}
            disabled={busy !== null}
            onClick={() => change(status)}
          >
            {ACTION_LABELS[status] ?? ORDER_STATUS_META[status].label}
          </Button>
        ))}
      </div>
      <p className="text-xs text-slate-500">The customer is notified by push, email and SMS.</p>
    </div>
  );
}

export function OrderDrawer({ order, onClose }: { order: Order; onClose: () => void }) {
  const history = [...order.statusHistory].sort((a, b) => b.at - a.at);

  return (
    <Drawer
      onClose={onClose}
      title={<span className="font-mono">{order.orderNumber}</span>}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} meta={ORDER_STATUS_META} />
          {order.role === 'dealer' && <Badge tone="brand">Dealer pricing</Badge>}
          <span>{formatDateTime(order.createdAt)}</span>
        </span>
      }
      footer={<StatusActions key={order.status} order={order} />}
    >
      <DrawerSection title="Customer">
        <DetailList
          rows={[
            ['Name', order.userName],
            ['Phone', order.userPhone],
            ['Email', order.userEmail],
          ]}
        />
      </DrawerSection>

      <DrawerSection title={`Items (${order.itemCount})`}>
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {order.items.map((item) => (
            <li key={item.productId} className="flex items-center gap-3 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary URLs of any host */}
              <img src={item.imageUrl} alt="" className="size-12 shrink-0 rounded-md bg-slate-100 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                <p className="text-xs text-slate-500">
                  {item.qty} × {formatInr(item.unitPrice)}
                </p>
              </div>
              <p className="text-sm font-semibold text-slate-900">{formatInr(item.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between text-slate-600">
            <dt>Subtotal</dt>
            <dd>{formatInr(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between text-slate-600">
            <dt>Shipping</dt>
            <dd>{order.shipping === 0 ? 'Free' : formatInr(order.shipping)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-1 font-semibold text-slate-900">
            <dt>Total</dt>
            <dd>{formatInr(order.total)}</dd>
          </div>
        </dl>
      </DrawerSection>

      <DrawerSection title="Delivery address">
        <AddressBlock address={order.address} />
      </DrawerSection>

      <DrawerSection title="Payment">
        <DetailList
          rows={[
            ['Method', order.payment.method === 'cod' ? 'Cash on delivery' : 'Razorpay'],
            ['Status', <StatusBadge key="s" status={order.payment.status} meta={PAYMENT_STATUS_META} />],
            ['Razorpay order', order.payment.razorpayOrderId && <code className="text-xs">{order.payment.razorpayOrderId}</code>],
            ['Payment id', order.payment.razorpayPaymentId && <code className="text-xs">{order.payment.razorpayPaymentId}</code>],
          ]}
        />
      </DrawerSection>

      <DrawerSection title="Status history">
        <ol className="relative ml-2 space-y-4 border-l border-slate-200 pl-5">
          {history.map((entry, index) => (
            <li key={`${entry.at}-${index}`} className="relative">
              <span className="absolute -left-[26px] top-1 size-2.5 rounded-full bg-brand-500 ring-4 ring-white" />
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={entry.status as OrderStatus} meta={ORDER_STATUS_META} />
                <span className="text-xs text-slate-500">{formatDateTime(entry.at)}</span>
              </div>
              {entry.note && <p className="mt-1 text-sm text-slate-600">{entry.note}</p>}
            </li>
          ))}
        </ol>
      </DrawerSection>
    </Drawer>
  );
}
