import type { ReactNode } from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import { formatAddress, osmUrl } from '@/lib/format';
import type { Address } from '@/lib/types';

/** Two-column label/value list. Rows with an empty value are skipped. */
export function DetailList({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200">
      {rows
        .filter(([, value]) => value !== undefined && value !== null && value !== '')
        .map(([label, value]) => (
          <div key={label} className="grid grid-cols-3 gap-3 px-3 py-2 text-sm">
            <dt className="text-slate-500">{label}</dt>
            <dd className="col-span-2 break-words text-slate-900">{value}</dd>
          </div>
        ))}
    </dl>
  );
}

export function AddressBlock({ address }: { address: Address }) {
  const mapUrl = osmUrl(address);
  return (
    <div className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm">
      <MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
      <div className="min-w-0">
        {address.label && <p className="font-medium text-slate-900">{address.label}</p>}
        <p className="text-slate-700">{formatAddress(address)}</p>
        {mapUrl && (
          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
          >
            View on OpenStreetMap <ExternalLink className="size-3" aria-hidden />
          </a>
        )}
      </div>
    </div>
  );
}
