'use client';

import { useState } from 'react';
import { Check, Store, X } from 'lucide-react';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LiveIndicator, PageHeader } from '@/components/ui/PageHeader';
import { QueryState } from '@/components/ui/States';
import { Tabs } from '@/components/ui/Tabs';
import { useAdminAction } from '@/hooks/useAdminAction';
import { useUsersByRole } from '@/hooks/useAdminData';
import { setDealerStatus } from '@/lib/client/actions';
import { formatDate } from '@/lib/format';
import { dealerStatusMessage } from '@/lib/messages';
import { DEALER_STATUS_META } from '@/lib/status';
import type { DealerStatus, UserProfile } from '@/lib/types';

const TABS: DealerStatus[] = ['pending', 'approved', 'rejected'];

function DealerActions({ dealer }: { dealer: UserProfile }) {
  const { db, busy, run } = useAdminAction();

  const decide = (status: 'approved' | 'rejected') =>
    run(status, {
      write: () => setDealerStatus(db, dealer.uid, status),
      success: `${dealer.businessName || dealer.name} ${status}`,
      notify: { userId: dealer.uid, ...dealerStatusMessage(status), type: 'dealer', channels: ['push', 'email'] },
    });

  return (
    <div className="flex justify-end gap-2">
      {dealer.dealerStatus !== 'approved' && (
        <Button size="sm" variant="success" loading={busy === 'approved'} disabled={busy !== null} onClick={() => decide('approved')}>
          <Check className="size-3.5" /> Approve
        </Button>
      )}
      {dealer.dealerStatus !== 'rejected' && (
        <Button size="sm" variant="secondary" loading={busy === 'rejected'} disabled={busy !== null} onClick={() => decide('rejected')}>
          <X className="size-3.5" /> {dealer.dealerStatus === 'approved' ? 'Revoke' : 'Reject'}
        </Button>
      )}
    </div>
  );
}

export default function DealersPage() {
  const { data, loading, error } = useUsersByRole('dealer');
  const [tab, setTab] = useState<DealerStatus>('pending');

  const statusOf = (dealer: UserProfile): DealerStatus => dealer.dealerStatus ?? 'pending';
  const visible = data.filter((dealer) => statusOf(dealer) === tab);
  const options = TABS.map((value) => ({
    value,
    label: DEALER_STATUS_META[value].label,
    count: data.filter((dealer) => statusOf(dealer) === value).length,
  }));

  return (
    <>
      <PageHeader
        title="Dealers"
        description="Approve dealer applications to unlock wholesale pricing in the app."
        actions={<LiveIndicator />}
      />
      <Card>
        <div className="border-b border-slate-100 p-4">
          <Tabs options={options} value={tab} onChange={setTab} />
        </div>
        <QueryState
          loading={loading}
          error={error}
          empty={visible.length === 0}
          emptyIcon={Store}
          emptyTitle={`No ${DEALER_STATUS_META[tab].label.toLowerCase()} dealers`}
        >
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">GSTIN</th>
                  <th className="px-4 py-3">Applied</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((dealer) => (
                  <tr key={dealer.uid}>
                    <td className="px-4 py-3 font-medium text-slate-900">{dealer.businessName || '—'}</td>
                    <td className="px-4 py-3">
                      <p className="text-slate-900">{dealer.name}</p>
                      <p className="text-xs text-slate-500">
                        {dealer.email} · {dealer.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{dealer.city || dealer.address?.city || '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{dealer.gstin || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(dealer.createdAt)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={statusOf(dealer)} meta={DEALER_STATUS_META} />
                    </td>
                    <td className="px-4 py-3">
                      <DealerActions dealer={dealer} />
                    </td>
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
