'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, IndianRupee, ShoppingBag, Store, Wrench } from 'lucide-react';
import { RecentOrders } from '@/components/dashboard/RecentOrders';
import { StatCard } from '@/components/dashboard/StatCard';
import { OrderDrawer } from '@/components/orders/OrderDrawer';
import { StatusBadge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { LiveIndicator, PageHeader } from '@/components/ui/PageHeader';
import { QueryState } from '@/components/ui/States';
import { useOrders, useServiceRequests, useUsersByRole } from '@/hooks/useAdminData';
import { useNow } from '@/hooks/useNow';
import { formatInr, startOfTodayIst } from '@/lib/format';
import { isRevenueOrder, OPEN_SERVICE_STATUSES, SERVICE_STATUS_META, SERVICE_TYPE_LABELS } from '@/lib/status';
import type { Order } from '@/lib/types';

const RECENT_COUNT = 8;

function ViewAll({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex items-center text-xs font-medium text-brand-700 hover:underline">
      View all <ChevronRight className="size-3.5" />
    </Link>
  );
}

export default function DashboardPage() {
  const now = useNow();
  const orders = useOrders();
  const dealers = useUsersByRole('dealer');
  const service = useServiceRequests();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const todayStart = startOfTodayIst(now);
    const today = orders.data.filter((order) => (order.createdAt?.toMillis() ?? 0) >= todayStart);
    const revenue = (list: Order[]) =>
      list.filter(isRevenueOrder).reduce((sum, order) => sum + order.total, 0);
    return {
      todayCount: today.length,
      todayRevenue: revenue(today),
      totalRevenue: revenue(orders.data),
    };
  }, [orders.data, now]);

  const pendingDealers = dealers.data.filter((dealer) => dealer.dealerStatus === 'pending');
  const openTickets = service.data.filter((ticket) => OPEN_SERVICE_STATUSES.includes(ticket.status));
  const selected = selectedId ? orders.data.find((order) => order.id === selectedId) : undefined;

  return (
    <>
      <PageHeader title="Dashboard" description="Today at a glance. Everything updates in real time." actions={<LiveIndicator />} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's orders"
          value={stats.todayCount}
          hint={`${formatInr(stats.todayRevenue)} revenue today`}
          icon={ShoppingBag}
          loading={orders.loading}
        />
        <StatCard
          label="Revenue"
          value={formatInr(stats.totalRevenue)}
          hint="Paid + COD orders, excluding cancelled"
          icon={IndianRupee}
          loading={orders.loading}
        />
        <StatCard
          label="Pending dealers"
          value={pendingDealers.length}
          hint="Awaiting approval"
          icon={Store}
          loading={dealers.loading}
        />
        <StatCard
          label="Open service tickets"
          value={openTickets.length}
          hint="Open, scheduled or in progress"
          icon={Wrench}
          loading={service.loading}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Recent orders" action={<ViewAll href="/orders" />} />
          <QueryState
            loading={orders.loading}
            error={orders.error}
            empty={orders.data.length === 0}
            emptyIcon={ShoppingBag}
            emptyTitle="No orders yet"
            emptyDescription="Orders placed in the app will appear here instantly."
          >
            <RecentOrders
              orders={orders.data.slice(0, RECENT_COUNT)}
              highlighted={new Set(orders.arrivals)}
              now={now}
              onSelect={(order) => setSelectedId(order.id)}
            />
          </QueryState>
        </Card>

        <Card>
          <CardHeader title="Open service tickets" action={<ViewAll href="/service" />} />
          <QueryState
            loading={service.loading}
            error={service.error}
            empty={openTickets.length === 0}
            emptyIcon={Wrench}
            emptyTitle="All caught up"
            emptyDescription="No open service requests."
          >
            <ul className="divide-y divide-slate-100">
              {openTickets.slice(0, 6).map((ticket) => (
                <li key={ticket.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {SERVICE_TYPE_LABELS[ticket.type]} · {ticket.userName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {ticket.ticketNumber} · {ticket.preferredDate}
                    </p>
                  </div>
                  <StatusBadge status={ticket.status} meta={SERVICE_STATUS_META} />
                </li>
              ))}
            </ul>
          </QueryState>
        </Card>
      </div>

      {selected && <OrderDrawer order={selected} onClose={() => setSelectedId(null)} />}
    </>
  );
}
