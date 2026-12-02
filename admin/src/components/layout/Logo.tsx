import { Droplet } from 'lucide-react';

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 shadow-md shadow-brand-900/20">
        <Droplet className="size-5 fill-white/30 text-white" aria-hidden />
      </div>
      <div className="leading-tight">
        <p className={`text-[15px] font-semibold ${inverted ? 'text-white' : 'text-slate-900'}`}>AquaPure</p>
        <p className={`text-[11px] font-medium uppercase tracking-wider ${inverted ? 'text-brand-200' : 'text-brand-600'}`}>
          Admin
        </p>
      </div>
    </div>
  );
}
