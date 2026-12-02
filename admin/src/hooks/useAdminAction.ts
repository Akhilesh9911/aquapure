'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useAdmin } from '@/components/auth/AuthProvider';
import { describeResults, sendNotification } from '@/lib/client/actions';
import type { NotifyRequest } from '@/lib/types';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * Runs an admin Firestore write, then (optionally) notifies the customer via
 * /api/notify, with toasts for each step. `busy` holds the key of the running action.
 */
export function useAdminAction() {
  const { db, user } = useAdmin();
  const [busy, setBusy] = useState<string | null>(null);

  async function run(key: string, options: { write: () => Promise<unknown>; success: string; notify?: NotifyRequest }) {
    setBusy(key);
    try {
      await options.write();
      toast.success(options.success);
    } catch (error) {
      toast.error('Update failed', { description: message(error) });
      setBusy(null);
      return false;
    }

    if (options.notify) {
      try {
        const results = await sendNotification(user, options.notify);
        toast.message('Customer notified', { description: describeResults(results) });
      } catch (error) {
        toast.warning('Saved, but the notification could not be sent', { description: message(error) });
      }
    }
    setBusy(null);
    return true;
  }

  return { db, busy, run };
}
