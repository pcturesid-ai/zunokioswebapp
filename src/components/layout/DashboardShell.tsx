'use client';

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAction } from '@/modules/auth/actions';
import { NavigationProgress } from './NavigationProgress';

interface DashboardShellProps {
  children: ReactNode;
  email: string | undefined;
  kiosNama: string | null;
  role: 'owner' | 'kasir' | null;
  isPlatformAdmin?: boolean;
  isSuspended?: boolean;
  subscriptionExpired?: boolean;
}

function NavIcon({ name, active }: { name: string; active: boolean }) {
  const cls = `h-5 w-5 transition-transform duration-150 ${active ? 'stroke-[2.3] scale-105' : 'stroke-[1.75]'}`;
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
    case 'barcode':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
          <path d="M7 9v6M10 9v6M14 9v6M17 9v6" />
        </svg>
      );
    case 'rekap':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v18h18" />
          <path d="M7 16v-4" />
          <path d="M12 16V8" />
          <path d="M17 16v-6" />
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

function MiniSpinner() {
  return (
    <svg className="h-5 w-5 animate-spin text-[#0059AD]" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
      <path className="opacity-90" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3Z" />
    </svg>
  );
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Beranda', sidebarLabel: 'Beranda', icon: 'home' },
  { href: '/dashboard/stok-voucher', label: 'Stok SN', sidebarLabel: 'Stok Voucher & IMEI', icon: 'barcode' },
  { href: '/dashboard/transaksi', label: 'Riwayat', sidebarLabel: 'Riwayat Transaksi', icon: 'transaksi' },
  { href: '/dashboard/rekap', label: 'Rekap', sidebarLabel: 'Rekap', icon: 'rekap' },
  { href: '/dashboard/billing', label: 'Akun', sidebarLabel: 'Akun', icon: 'billing' },
];

export function DashboardShell({
  children,
  email,
  kiosNama,
  role,
  isPlatformAdmin = false,
  isSuspended = false,
  subscriptionExpired = false,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const isKasirRoute = pathname.startsWith('/dashboard/kasir');

  const isActive = (href: string) =>
    href === '/dashboard'
      ? pathname === '/dashboard' || isKasirRoute
      : pathname.startsWith(href);

  const handleNavClick = (href: string) => {
    if (pathname !== href) {
      setPendingHref(href);
    }
  };

  return (
    <div className={`min-h-screen bg-[#F3F6FA] md:flex md:pb-0 ${isKasirRoute ? 'pb-4' : 'pb-20'}`}>
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>

      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white md:flex print:hidden">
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
            const loading = pendingHref === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => handleNavClick(item.href)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.98] ${
                  active
                    ? 'bg-[#0059AD] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {loading && !active ? (
                  <MiniSpinner />
                ) : (
                  <NavIcon name={item.icon} active={active} />
                )}
                <span>{item.sidebarLabel}</span>
              </Link>
            );
          })}

          {isPlatformAdmin && (
            <div className="pt-3 mt-3 border-t border-slate-100">
              <Link
                href="/admin"
                onClick={() => handleNavClick('/admin')}
                className="flex items-center gap-3 rounded-xl bg-[#0B1F3A] px-3.5 py-2.5 text-sm font-bold text-[#FFC107] shadow-sm transition hover:bg-[#132f57] active:scale-[0.98]"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
                <span>Admin Panel</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <p className="truncate text-xs font-medium text-slate-600">{email}</p>
          <form action={logoutAction} className="mt-2.5">
            <button
              type="submit"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 active:scale-[0.98]"
            >
              Keluar
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {!isPlatformAdmin && (isSuspended || subscriptionExpired) && (
          <div className="bg-rose-600 px-4 py-2.5 text-center text-xs font-bold text-white print:hidden">
            {isSuspended
              ? 'Kios Anda sedang dibekukan sementara oleh Admin. '
              : 'Masa aktif langganan kios Anda telah berakhir (mode baca saja). '}
            <Link href="/dashboard/billing" className="underline">
              Perpanjang di menu Akun
            </Link>
          </div>
        )}
        <main className="mx-auto w-full max-w-5xl flex-1 animate-zk-fade-in md:p-6">
          {children}
        </main>
      </div>

      {/* Bottom Navigation Mobile (4 menu: Beranda, Riwayat, Rekap, Akun) */}
      {!isKasirRoute && (
        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white/95 px-2 pb-1.5 pt-1.5 backdrop-blur shadow-[0_-4px_20px_rgba(0,0,0,0.04)] md:hidden print:hidden">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            const loading = pendingHref === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => handleNavClick(item.href)}
                className={`relative flex flex-1 flex-col items-center justify-center rounded-xl py-1 text-[11px] font-semibold transition-all duration-150 active:scale-90 ${
                  active || loading ? 'text-[#0059AD]' : 'text-slate-400'
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200 ${
                    active ? 'bg-[#EEF4FB]' : ''
                  }`}
                >
                  {loading && !active ? (
                    <MiniSpinner />
                  ) : (
                    <NavIcon name={item.icon} active={active} />
                  )}
                </span>
                <span className="mt-0.5">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
