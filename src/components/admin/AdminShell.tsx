'use client';

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAction } from '@/modules/auth/actions';
import { NavigationProgress } from '@/components/layout/NavigationProgress';
import type { AdminRole } from '@/modules/admin/types';

interface AdminShellProps {
  children: ReactNode;
  email: string | undefined;
  adminRole: AdminRole | null;
}

const ADMIN_NAV = [
  { href: '/admin', label: 'Ringkasan', sidebarLabel: 'Ringkasan & KPI', icon: 'overview' },
  { href: '/admin/kios', label: 'Kios', sidebarLabel: 'Manajemen Kios', icon: 'kios' },
  { href: '/admin/pembayaran', label: 'Billing', sidebarLabel: 'Pembayaran & Paket', icon: 'billing' },
  { href: '/admin/pengguna', label: 'User', sidebarLabel: 'Pengguna & Admin', icon: 'users' },
  { href: '/admin/pengumuman', label: 'Sistem', sidebarLabel: 'Pengumuman & Pengaturan', icon: 'system' },
];

function AdminIcon({ name, active }: { name: string; active: boolean }) {
  const cls = `h-5 w-5 transition-transform duration-150 ${active ? 'scale-105 stroke-[2.2]' : 'stroke-[1.8]'}`;
  switch (name) {
    case 'overview':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case 'kios':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-6 9 6v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z" />
          <path d="M9 22V12h6v10" />
        </svg>
      );
    case 'billing':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
          <path d="M6 15h4" />
        </svg>
      );
    case 'users':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
  }
}

function MiniSpinner() {
  return (
    <svg className="h-5 w-5 animate-spin text-[#FFC107]" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
      <path className="opacity-90" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3Z" />
    </svg>
  );
}

export function AdminShell({ children, email, adminRole }: AdminShellProps) {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);

  const handleNavClick = (href: string) => {
    if (pathname !== href) setPendingHref(href);
  };

  return (
    <div className="min-h-screen bg-[#EEF2F7] pb-20 md:flex md:pb-0">
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>

      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-gradient-to-b from-[#0B1F3A] to-[#0F294A] text-white md:flex">
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
              <img src="/assets/logo-center.png" alt="Zuno Kios" className="h-full w-full object-contain" />
            </div>
            <div>
              <p className="text-sm font-extrabold leading-tight tracking-tight">Zuno Kios</p>
              <span className="inline-block rounded bg-[#FFC107] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-900">
                {adminRole === 'support' ? 'SUPPORT' : 'SUPER ADMIN'}
              </span>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {ADMIN_NAV.map((item) => {
            const active = isActive(item.href);
            const loading = pendingHref === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => handleNavClick(item.href)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.98] ${
                  active
                    ? 'bg-[#0059AD] text-white shadow-sm shadow-black/20'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {loading && !active ? (
                  <MiniSpinner />
                ) : (
                  <AdminIcon name={item.icon} active={active} />
                )}
                <span>{item.sidebarLabel}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-4">
          <Link
            href="/dashboard"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20 active:scale-[0.98]"
          >
            <span>←</span>
            <span>Aplikasi Kios</span>
          </Link>
          <p className="truncate px-1 text-[11px] text-slate-400">{email}</p>
          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 active:scale-[0.98]"
            >
              Keluar
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between bg-[#0B1F3A] px-4 py-3 text-white shadow-sm md:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white p-1">
              <img src="/assets/logo-center.png" alt="Zuno Kios" className="h-full w-full object-contain" />
            </div>
            <div>
              <p className="text-xs font-extrabold leading-tight">Admin Panel</p>
              <span className="inline-block rounded bg-[#FFC107] px-1.5 py-0.5 text-[9px] font-black uppercase text-slate-900">
                {adminRole === 'support' ? 'SUPPORT' : 'SUPER ADMIN'}
              </span>
            </div>
          </div>

          <Link
            href="/dashboard"
            className="rounded-xl bg-white/15 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/25 active:scale-95"
          >
            ← Kios
          </Link>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 animate-zk-fade-in p-4 md:p-6">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white/95 px-1 pb-1.5 pt-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur md:hidden">
        {ADMIN_NAV.map((item) => {
          const active = isActive(item.href);
          const loading = pendingHref === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => handleNavClick(item.href)}
              className={`relative flex flex-1 flex-col items-center justify-center rounded-xl py-1 text-[10px] font-bold transition-all duration-150 active:scale-90 ${
                active || loading ? 'text-[#0059AD]' : 'text-slate-400'
              }`}
            >
              <span
                className={`mb-0.5 flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  active ? 'bg-[#EEF4FB] text-[#0059AD]' : ''
                }`}
              >
                {loading && !active ? (
                  <svg className="h-4 w-4 animate-spin text-[#0059AD]" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
                    <path className="opacity-90" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3Z" />
                  </svg>
                ) : (
                  <AdminIcon name={item.icon} active={active} />
                )}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
