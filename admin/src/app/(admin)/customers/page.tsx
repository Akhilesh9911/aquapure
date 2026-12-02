'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { SearchInput } from '@/components/ui/Fields';
import { PageHeader } from '@/components/ui/PageHeader';
import { QueryState } from '@/components/ui/States';
import { useUsersByRole } from '@/hooks/useAdminData';
import { formatDate } from '@/lib/format';

export default function CustomersPage() {
  const { data, loading, error } = useUsersByRole('customer');
  const [search, setSearch] = useState('');

  const term = search.trim().toLowerCase();
  const visible = term
    ? data.filter((user) =>
        [user.name, user.email, user.phone].some((value) => value?.toLowerCase().includes(term)),
      )
    : data;

  return (
    <>
      <PageHeader title="Customers" description={`${data.length} registered customers, newest first.`} />
      <Card>
        <div className="border-b border-slate-100 p-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, email or phone" />
        </div>
        <QueryState
          loading={loading}
          error={error}
          empty={visible.length === 0}
          emptyIcon={Users}
          emptyTitle={data.length === 0 ? 'No customers yet' : 'No customers match'}
        >
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((user) => (
                  <tr key={user.uid}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-semibold uppercase text-brand-700">
                          {(user.name || user.email || '?').slice(0, 1)}
                        </div>
                        <span className="font-medium text-slate-900">{user.name || '—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{user.email}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{user.phone || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{user.address?.city || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(user.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </QueryState>
      </Card>
    </>
  );
}
