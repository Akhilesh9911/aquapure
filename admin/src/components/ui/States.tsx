import type { ReactNode } from 'react';
import { Inbox, LoaderCircle, TriangleAlert, type LucideIcon } from 'lucide-react';

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
      <LoaderCircle className="size-5 animate-spin text-brand-500" aria-hidden />
      {label}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-brand-50 text-brand-600">
        <Icon className="size-6" aria-hidden />
      </div>
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
    </div>
  );
}

export function ErrorState({ error }: { error: Error }) {
  return (
    <EmptyState
      icon={TriangleAlert}
      title="Couldn't load data"
      description={error.message.includes('permission') ? 'Check Firestore rules and your admin role.' : error.message}
    />
  );
}

/** Standard loading → error → empty → content switch for live lists. */
export function QueryState({
  loading,
  error,
  empty,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  children,
}: {
  loading: boolean;
  error: Error | null;
  empty: boolean;
  emptyTitle: string;
  emptyDescription?: ReactNode;
  emptyIcon?: LucideIcon;
  children: ReactNode;
}) {
  if (loading) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  if (empty) return <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />;
  return <>{children}</>;
}
