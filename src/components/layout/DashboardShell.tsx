'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAction } from '@/modules/auth/actions';

interface DashboardShellProps {
  children: ReactNode;
  email: string | undefined;
  kiosNama: string | null;
  role: 'owner' | 'kasir' | null;
}

function NavIcon({ name, active }: { name: string; active: boolean }) {
  const cls = `h-5 w-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.75]'}`;
  switch (name) {
    case 'home':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20v-9.5Z" />
        </svg>
      );
    case 'transaksi':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 1V2l-1 1-3-2-3 2-3-2-3 2-3-2Z" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
      );
    case 'produk':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'layanan':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20a8 8 0 0 1 16 0" />
        </svg>
      );
  }
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Home', icon: 'home' },
  { href: '/dashboard/transaksi', label: 'Transaksi', icon: 'transaksi' },
  { href: '/dashboard/produk', label: 'Produk', icon: 'produk' },
  { href: '/dashboard/layanan', label: 'Layanan', icon: 'layanan' },
  { href: '/dashboard/billing', label: 'Akun', icon: 'billing' },
];

export function DashboardShell({
  children,
  email,
  kiosNama,
  role,
}: DashboardShellProps) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-[#F3F6FA] pb-20 md:flex md:pb-0">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white md:flex">
        <div className="flex h-16 items-center border-b border-slate-100 px-5">
          <img src="/assets/logo-left-tag.png" alt="Zuno Kios" className="h-9 w-auto" />
        </div>

        <div className="p-4">
          <div className="rounded-2xl bg-gradient-to-br from-[#0059AD] to-[#004182] p-3.5 text-white shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-blue-100">Kios Aktif</span>
              {role && (
                <span className="rounded-full bg-[#FFC107] px-2 py-0.5 text-[10px] font-bold uppercase text-slate-900">
                  {role}
                </span>
              )}
            </div>
            <p className="mt-1 truncate text-sm font-bold">{kiosNama ?? 'Zuno Kios'}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-[#0059AD] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <NavIcon name={item.icon} active={active} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <p className="truncate text-xs font-medium text-slate-600">{email}</p>
          <form action={logoutAction} className="mt-2.5">
            <button
              type="submit"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Keluar
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-5xl flex-1 md:p-6">{children}</main>
      </div>

      {/* Bottom Navigation Mobile (gaya PPOB) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white px-2 pb-1.5 pt-2 shadow-[0_-4px_20px_rgba(0,0,0,0.04)] md:hidden">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-1 flex-col items-center justify-center py-0.5 text-[11px] font-semibold transition ${
                active ? 'text-[#0059AD]' : 'text-slate-400'
              }`}
            >
              <NavIcon name={item.icon} active={active} />
              <span className="mt-1">{item.label}</span>
              {active && (
                <span className="mt-0.5 h-0.5 w-5 rounded-full bg-[#0059AD]" />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
