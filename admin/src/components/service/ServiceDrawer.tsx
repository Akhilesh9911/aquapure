'use client';

import { useState, type FormEvent } from 'react';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AddressBlock, DetailList } from '@/components/ui/Details';
import { Drawer, DrawerSection } from '@/components/ui/Drawer';
import { Input, Label, Select, Textarea } from '@/components/ui/Fields';
import { useAdminAction } from '@/hooks/useAdminAction';
import { updateServiceRequest } from '@/lib/client/actions';
import { formatDateTime } from '@/lib/format';
import { serviceStatusMessage } from '@/lib/messages';
import { SERVICE_STATUS_META, SERVICE_TRANSITIONS, SERVICE_TYPE_LABELS } from '@/lib/status';
import type { ServiceRequest, ServiceStatus } from '@/lib/types';

function ServiceForm({ ticket, onSaved }: { ticket: ServiceRequest; onSaved: () => void }) {
  const { db, busy, run } = useAdminAction();
  const [status, setStatus] = useState<ServiceStatus>(ticket.status);
  const [technician, setTechnician] = useState(ticket.technician ?? '');
  const [adminNote, setAdminNote] = useState(ticket.adminNote ?? '');
  const statusOptions = [ticket.status, ...SERVICE_TRANSITIONS[ticket.status]];

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const patch = { status, technician: technician.trim(), adminNote: adminNote.trim() };
    const customerFacingChange = status !== ticket.status || patch.technician !== (ticket.technician ?? '');
    const saved = await run('save', {
      write: () => updateServiceRequest(db, ticket.id, patch),
      success: `${ticket.ticketNumber} updated`,
      notify: customerFacingChange
        ? {
            userId: ticket.userId,
            ...serviceStatusMessage({ ticketNumber: ticket.ticketNumber, technician: patch.technician }, status),
            type: 'service',
            refId: ticket.id,
            channels: ['push', 'sms'],
          }
        : undefined,
    });
    if (saved) onSaved();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="technician">Technician</Label>
          <Input
            id="technician"
            value={technician}
            onChange={(event) => setTechnician(event.target.value)}
            placeholder="Assign a technician"
          />
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" value={status} onChange={(event) => setStatus(event.target.value as ServiceStatus)}>
            {statusOptions.map((value) => (
              <option key={value} value={value}>
                {SERVICE_STATUS_META[value].label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="adminNote">Admin note</Label>
        <Textarea
          id="adminNote"
          rows={2}
          value={adminNote}
          onChange={(event) => setAdminNote(event.target.value)}
          placeholder="Visible to the customer in the app"
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Status or technician changes notify the customer (push + SMS).</p>
        <Button type="submit" loading={busy === 'save'}>
          Save
        </Button>
      </div>
    </form>
  );
}

export function ServiceDrawer({ ticket, onClose }: { ticket: ServiceRequest; onClose: () => void }) {
  return (
    <Drawer
      onClose={onClose}
      title={<span className="font-mono">{ticket.ticketNumber}</span>}
      subtitle={
        <span className="flex items-center gap-2">
          <StatusBadge status={ticket.status} meta={SERVICE_STATUS_META} />
          <span>{SERVICE_TYPE_LABELS[ticket.type]}</span>
        </span>
      }
      footer={<ServiceForm key={`${ticket.id}-${ticket.status}`} ticket={ticket} onSaved={onClose} />}
    >
      <DrawerSection title="Request">
        <DetailList
          rows={[
            ['Customer', ticket.userName],
            ['Phone', ticket.userPhone],
            ['Product', ticket.productName],
            ['Preferred', `${ticket.preferredDate} · ${ticket.timeSlot}`],
            ['Technician', ticket.technician],
            ['Customer notes', ticket.notes],
            ['Created', formatDateTime(ticket.createdAt)],
            ['Updated', formatDateTime(ticket.updatedAt)],
          ]}
        />
      </DrawerSection>
      <DrawerSection title="Visit address">
        <AddressBlock address={ticket.address} />
      </DrawerSection>
    </Drawer>
  );
}
