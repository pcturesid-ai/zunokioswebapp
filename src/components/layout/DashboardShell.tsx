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
  const cls = `h-5 w-5 ${active ? 'stroke-[2.2]' : 'stroke-[1.75]'}`;
  switch (name) {
    case 'home':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case 'transaksi':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 1V2l-1 1-3-2-3 2-3-2-3 2-3-2Z" />
          <path d="M8 8h8" />
          <path d="M8 12h8" />
          <path d="M8 16h5" />
        </svg>
      );
    case 'produk':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
          <path d="m3.3 7 8.7 5 8.7-5" />
          <path d="M12 22V12" />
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
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
        </svg>
      );
  }
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Ringkasan', shortLabel: 'Ringkasan', icon: 'home' },
  { href: '/dashboard/transaksi', label: 'Transaksi', shortLabel: 'Transaksi', icon: 'transaksi' },
  { href: '/dashboard/produk', label: 'Produk', shortLabel: 'Produk', icon: 'produk' },
  { href: '/dashboard/layanan', label: 'Layanan', shortLabel: 'Layanan', icon: 'layanan' },
  { href: '/dashboard/billing', label: 'Langganan', shortLabel: 'Paket', icon: 'billing' },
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
    <div className="min-h-screen bg-[#F4F7FB] pb-24 md:flex md:pb-0">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white md:flex">
        <div className="flex h-16 items-center border-b border-slate-100 px-5">
          <img src="/assets/logo-left-tag.png" alt="Zuno Kios" className="h-9 w-auto" />
        </div>

        <div className="p-4">
          <div className="rounded-2xl border border-brand-blue/15 bg-gradient-to-br from-brand-blue/5 to-brand-blue/10 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-blue">
                Kios Aktif
              </span>
              {role && (
                <span className="rounded-full bg-brand-yellow px-2 py-0.5 text-[10px] font-bold uppercase text-slate-900">
                  {role}
                </span>
              )}
            </div>
            <p className="mt-1 truncate text-sm font-bold text-slate-900">
              {kiosNama ?? 'Belum ada kios'}
            </p>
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
                    ? 'bg-brand-blue text-white shadow-sm shadow-brand-blue/25'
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
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-blue/10 text-xs font-bold text-brand-blue">
              {(email ?? 'U').slice(0, 1).toUpperCase()}
            </div>
            <p className="truncate text-xs font-medium text-slate-700">{email}</p>
          </div>
          <form action={logoutAction} className="mt-3">
            <button
              type="submit"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Keluar
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar Mobile */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur md:hidden">
          <Link href="/dashboard" className="flex items-center gap-2">
            <img src="/assets/logo-left.png" alt="Zuno Kios" className="h-7 w-auto" />
          </Link>
          <div className="flex items-center gap-2">
            {kiosNama && (
              <span className="max-w-[130px] truncate rounded-full bg-brand-blue/10 px-2.5 py-1 text-[11px] font-semibold text-brand-blue">
                {kiosNama}
              </span>
            )}
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Keluar
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">{children}</main>
      </div>

      {/* Bottom Navigation Mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200/90 bg-white/95 px-1 pb-1 pt-1.5 backdrop-blur md:hidden">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center justify-center rounded-xl py-1.5 text-[11px] font-semibold transition ${
                active ? 'text-brand-blue' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <NavIcon name={item.icon} active={active} />
              <span className="mt-1">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
