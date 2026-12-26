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

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Ringkasan', shortLabel: 'Home', icon: '📊' },
  { href: '/dashboard/transaksi', label: 'Transaksi', shortLabel: 'Transaksi', icon: '🧾' },
  { href: '/dashboard/produk', label: 'Produk', shortLabel: 'Produk', icon: '📦' },
  { href: '/dashboard/layanan', label: 'Layanan', shortLabel: 'Layanan', icon: '⚡' },
  { href: '/dashboard/billing', label: 'Langganan', shortLabel: 'Paket', icon: '💳' },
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
    <div className="min-h-screen bg-slate-50 pb-20 md:flex md:pb-0">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5">
          <img src="/assets/logo-left-tag.png" alt="Zuno Kios" className="h-9 w-auto" />
        </div>

        <div className="border-b border-slate-100 px-4 py-3">
          <div className="rounded-xl bg-brand-blue/5 px-3 py-2.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-brand-blue">
              Kios Aktif
            </p>
            <p className="truncate text-sm font-bold text-slate-900">
              {kiosNama ?? 'Belum ada kios'}
            </p>
            {role && (
              <span className="mt-1 inline-block rounded-full bg-brand-yellow/25 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-900">
                {role}
              </span>
            )}
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-brand-blue text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <p className="truncate text-xs font-medium text-slate-700">{email}</p>
          <form action={logoutAction} className="mt-2.5">
            <button
              type="submit"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Keluar
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar Mobile */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:hidden">
          <Link href="/dashboard" className="flex items-center gap-2">
            <img src="/assets/logo-left.png" alt="Zuno Kios" className="h-7 w-auto" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="max-w-[140px] truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
              {kiosNama ?? 'Zuno Kios'}
            </span>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600"
              >
                Keluar
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">{children}</main>
      </div>

      {/* Bottom Navigation Mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center justify-center py-2 text-[11px] font-medium ${
                active ? 'text-brand-blue' : 'text-slate-500'
              }`}
            >
              <span className="text-base leading-none" aria-hidden="true">
                {item.icon}
              </span>
              <span className="mt-1">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
