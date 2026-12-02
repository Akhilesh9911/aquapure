'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useOrders } from '@/hooks/useAdminData';
import { formatInr } from '@/lib/format';

/** Toasts every order that arrives while the admin panel is open, on any page. */
export function NewOrderWatcher() {
  const router = useRouter();
  const { data, arrivals } = useOrders();
  const announced = useRef(new Set<string>());

  useEffect(() => {
    for (const id of arrivals) {
      if (announced.current.has(id)) continue;
      const order = data.find((o) => o.id === id);
      if (!order) continue;
      announced.current.add(id);
      toast.success(`New order ${order.orderNumber}`, {
        description: `${order.userName || 'Customer'} · ${formatInr(order.total)} · ${order.payment.method.toUpperCase()}`,
        action: { label: 'View', onClick: () => router.push('/orders') },
        duration: 8000,
      });
    }
  }, [arrivals, data, router]);

  return null;
}
