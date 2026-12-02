'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { signOut, useAdmin } from '@/components/auth/AuthProvider';
import { Logo } from '@/components/layout/Logo';

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/dealers', label: 'Dealers', icon: Store },
  { href: '/service', label: 'Service Desk', icon: Wrench },
  { href: '/products', label: 'Products', icon: Package },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/automation', label: 'Automation', icon: Sparkles },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { profile } = useAdmin();

  return (
    <nav className="flex h-full flex-col bg-gradient-to-b from-brand-950 via-brand-900 to-brand-800 text-brand-50">
      <div className="px-5 py-5">
        <Logo inverted />
      </div>
      <ul className="flex-1 space-y-1 px-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active ? 'bg-white/15 text-white shadow-inner' : 'text-brand-100/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="size-4.5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-white/10 p-4">
        <p className="truncate text-sm font-medium text-white">{profile.name || 'Admin'}</p>
        <p className="truncate text-xs text-brand-200">{profile.email}</p>
        <button
          type="button"
          onClick={() => signOut()}
          className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-brand-100 hover:text-white"
        >
          <LogOut className="size-3.5" aria-hidden />
          Sign out
        </button>
      </div>
    </nav>
  );
}
