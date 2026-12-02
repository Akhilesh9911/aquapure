'use client';

import { useState } from 'react';
import { Wrench } from 'lucide-react';
import { ServiceDrawer } from '@/components/service/ServiceDrawer';
import { StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { LiveIndicator, PageHeader } from '@/components/ui/PageHeader';
import { QueryState } from '@/components/ui/States';
import { Tabs } from '@/components/ui/Tabs';
import { useServiceRequests } from '@/hooks/useAdminData';
import { useNow } from '@/hooks/useNow';
import { formatRelative } from '@/lib/format';
import { SERVICE_STATUS_META, SERVICE_TYPE_LABELS } from '@/lib/status';
import { SERVICE_STATUSES, type ServiceStatus } from '@/lib/types';

type Filter = ServiceStatus | 'all';

export default function ServiceDeskPage() {
  const { data, loading, error } = useServiceRequests();
  const now = useNow();
  const [filter, setFilter] = useState<Filter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visible = filter === 'all' ? data : data.filter((ticket) => ticket.status === filter);
  const selected = selectedId ? data.find((ticket) => ticket.id === selectedId) : undefined;
  const options = [
    { value: 'all' as Filter, label: 'All', count: data.length },
    ...SERVICE_STATUSES.map((value) => ({
      value: value as Filter,
      label: SERVICE_STATUS_META[value].label,
      count: data.filter((ticket) => ticket.status === value).length,
    })),
  ];

  return (
    <>
      <PageHeader
        title="Service Desk"
        description="Installation, repair, filter change and AMC requests from customers."
        actions={<LiveIndicator />}
      />
      <Card>
        <div className="border-b border-slate-100 p-4">
          <Tabs options={options} value={filter} onChange={setFilter} />
        </div>
        <QueryState
          loading={loading}
          error={error}
          empty={visible.length === 0}
          emptyIcon={Wrench}
          emptyTitle="No service requests"
          emptyDescription={filter === 'all' ? 'Requests booked in the app will appear here.' : undefined}
        >
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Preferred slot</th>
                  <th className="px-4 py-3">Technician</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((ticket) => (
                  <tr
                    key={ticket.id}
                    onClick={() => setSelectedId(ticket.id)}
                    className="cursor-pointer transition hover:bg-brand-50/60"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                      {ticket.ticketNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{ticket.userName}</p>
                      <p className="text-xs text-slate-500">{ticket.userPhone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-900">{SERVICE_TYPE_LABELS[ticket.type]}</p>
                      <p className="max-w-48 truncate text-xs text-slate-500">{ticket.productName}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {ticket.preferredDate} · {ticket.timeSlot}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{ticket.technician || '—'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={ticket.status} meta={SERVICE_STATUS_META} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatRelative(ticket.createdAt, now)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </QueryState>
      </Card>

      {selected && <ServiceDrawer ticket={selected} onClose={() => setSelectedId(null)} />}
    </>
  );
}
