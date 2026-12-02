'use client';

import { useMemo, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { OrderDrawer } from '@/components/orders/OrderDrawer';
import { OrdersTable } from '@/components/orders/OrdersTable';
import { Card } from '@/components/ui/Card';
import { SearchInput, Select } from '@/components/ui/Fields';
import { LiveIndicator, PageHeader } from '@/components/ui/PageHeader';
import { QueryState } from '@/components/ui/States';
import { useOrders } from '@/hooks/useAdminData';
import { ORDER_STATUS_META } from '@/lib/status';
import { ORDER_STATUSES, type Order, type OrderStatus, type PricingTier } from '@/lib/types';

function matches(order: Order, status: OrderStatus | 'all', role: PricingTier | 'all', search: string) {
  if (status !== 'all' && order.status !== status) return false;
  if (role !== 'all' && order.role !== role) return false;
  if (!search) return true;
  const term = search.toLowerCase();
  return order.orderNumber.toLowerCase().includes(term) || order.userName?.toLowerCase().includes(term);
}

export default function OrdersPage() {
  const { data, arrivals, loading, error } = useOrders();
  const [status, setStatus] = useState<OrderStatus | 'all'>('all');
  const [role, setRole] = useState<PricingTier | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewed, setViewed] = useState<ReadonlySet<string>>(new Set());

  const filtered = useMemo(
    () => data.filter((order) => matches(order, status, role, search.trim())),
    [data, status, role, search],
  );
  const highlighted = useMemo(() => new Set(arrivals.filter((id) => !viewed.has(id))), [arrivals, viewed]);
  const selected = selectedId ? data.find((order) => order.id === selectedId) : undefined;

  const open = (order: Order) => {
    setSelectedId(order.id);
    setViewed((prev) => new Set(prev).add(order.id));
  };

  return (
    <>
      <PageHeader
        title="Orders"
        description="Newest first. Orders placed in the app appear here instantly."
        actions={<LiveIndicator />}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search order no. or customer" />
          <div className="flex gap-3 sm:ml-auto">
            <Select
              aria-label="Filter by status"
              value={status}
              onChange={(event) => setStatus(event.target.value as OrderStatus | 'all')}
            >
              <option value="all">All statuses</option>
              {ORDER_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {ORDER_STATUS_META[value].label}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by buyer type"
              value={role}
              onChange={(event) => setRole(event.target.value as PricingTier | 'all')}
            >
              <option value="all">All buyers</option>
              <option value="customer">Customers</option>
              <option value="dealer">Dealers</option>
            </Select>
          </div>
        </div>

        <QueryState
          loading={loading}
          error={error}
          empty={filtered.length === 0}
          emptyIcon={ShoppingBag}
          emptyTitle={data.length === 0 ? 'No orders yet' : 'No orders match these filters'}
          emptyDescription={data.length === 0 ? 'New orders from the app will show up here in real time.' : undefined}
        >
          <OrdersTable orders={filtered} highlighted={highlighted} onSelect={open} />
        </QueryState>
      </Card>

      {selected && <OrderDrawer order={selected} onClose={() => setSelectedId(null)} />}
    </>
  );
}
