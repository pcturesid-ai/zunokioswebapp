'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Transaksi } from '@/modules/transaksi/types';
import { formatRupiah, formatTanggalPendek, todayIso } from '@/lib/format';
import { getLayananIcon } from '@/modules/layanan/constants';

interface DashboardOverviewProps {
  transaksi: Transaksi[];
  kiosNama: string | null;
}

const LAYANAN_UTAMA = [
  { name: 'Pulsa Reguler', label: 'Pulsa', icon: '/assets/icons/pulsa-reguler.png' },
  { name: 'Paket Data', label: 'Paket Data', icon: '/assets/icons/paket-data.png' },
  { name: 'Token Listrik', label: 'Token PLN', icon: '/assets/icons/token-listrik.png' },
  { name: 'Uang Digital', label: 'E-Wallet', icon: '/assets/icons/uang-digital.png' },
];

const LAYANAN_LAINNYA = [
  { name: 'Trf Bank', label: 'Trf Bank', icon: '/assets/icons/trf-bank.png' },
  { name: 'BPJS', label: 'BPJS', icon: '/assets/icons/bpjs.png' },
  { name: 'PDAM', label: 'PDAM', icon: '/assets/icons/pdam.png' },
  { name: 'Voucher Gosok', label: 'Voucher', icon: '/assets/icons/voucher-gosok.png' },
];

export function DashboardOverview({ transaksi, kiosNama }: DashboardOverviewProps) {
  const [hideAmount, setHideAmount] = useState(false);

  const today = todayIso();
  const monthPrefix = today.slice(0, 7);

  const stats = useMemo(() => {
    let omzetHariIni = 0;
    let labaHariIni = 0;
    let omzetBulanIni = 0;
    let labaBulanIni = 0;

    for (const t of transaksi) {
      if (t.jenis !== 'penjualan') continue;
      const laba = t.harga - t.modal;

      if (t.tgl === today) {
        omzetHariIni += t.harga;
        labaHariIni += laba;
      }
      if (t.tgl.startsWith(monthPrefix)) {
        omzetBulanIni += t.harga;
        labaBulanIni += laba;
      }
    }

    const days: { tgl: string; label: string; omzet: number; laba: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate(),
      ).padStart(2, '0')}`;
      days.push({ tgl: iso, label: formatTanggalPendek(iso), omzet: 0, laba: 0 });
    }
    const dayMap = new Map(days.map((d) => [d.tgl, d]));
    for (const t of transaksi) {
      if (t.jenis !== 'penjualan') continue;
      const bucket = dayMap.get(t.tgl);
      if (bucket) {
        bucket.omzet += t.harga;
        bucket.laba += t.harga - t.modal;
      }
    }
    const maxOmzet = Math.max(1, ...days.map((d) => d.omzet));

    return { omzetHariIni, labaHariIni, omzetBulanIni, labaBulanIni, days, maxOmzet };
  }, [transaksi, today, monthPrefix]);

  const mask = (value: number) => (hideAmount ? 'Rp ••••••' : formatRupiah(value));

  return (
    <div className="pb-6">
      {/* Top Blue Header Banner (Zuno Kios Blue) */}
      <div className="bg-gradient-to-br from-[#0059AD] to-[#004182] px-4 pb-16 pt-5 text-white md:rounded-3xl md:px-6 md:pt-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white p-1.5 shadow-sm">
              <img
                src="/assets/logo-center.png"
                alt="Zuno Kios"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs text-blue-100">
                Selamat Datang, {kiosNama ?? 'Zuno Kios'}
              </p>
              <p className="text-base font-extrabold tracking-tight sm:text-lg">
                Mudah dan Rapih!
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/dashboard/transaksi"
              aria-label="Riwayat Transaksi"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0059AD] shadow-xs transition hover:bg-blue-50"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </Link>
            <Link
              href="/dashboard/billing"
              aria-label="Paket Langganan"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFC107] text-slate-900 shadow-xs transition hover:brightness-95"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="8" r="5" />
                <path d="M20 21a8 8 0 1 0-16 0" />
              </svg>
              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#0059AD] bg-rose-500" />
            </Link>
          </div>
        </div>
      </div>

      {/* Overlapping Floating Summary Card */}
      <div className="mx-4 -mt-11 space-y-4 md:mx-0">
        <div className="rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70">
          {/* 2-Column Omzet & Laba */}
          <div className="grid grid-cols-2 gap-3 pb-3.5">
            <div className="min-w-0 border-r border-slate-100 pr-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <span>Omzet Hari Ini</span>
                <button
                  type="button"
                  onClick={() => setHideAmount((v) => !v)}
                  aria-label="Toggle nominal"
                  className="text-[#0059AD]"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
              </div>
              <p className="mt-1 truncate text-lg font-extrabold tabular-nums text-slate-900 sm:text-2xl">
                {mask(stats.omzetHariIni)}
              </p>
              <Link
                href="/dashboard/transaksi"
                className="mt-1 inline-flex items-center text-xs font-semibold text-[#0059AD] hover:underline"
              >
                Riwayat ›
              </Link>
            </div>

            <div className="min-w-0 pl-2">
              <p className="text-xs font-medium text-slate-500">Laba Hari Ini</p>
              <p className="mt-1 truncate text-lg font-extrabold tabular-nums text-[#0059AD] sm:text-2xl">
                {mask(stats.labaHariIni)}
              </p>
              <Link
                href="/dashboard/transaksi"
                className="mt-1 inline-flex items-center text-xs font-semibold text-[#0059AD] hover:underline"
              >
                Detail ›
              </Link>
            </div>
          </div>

          {/* 3 Quick Action Pills */}
          <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
            <Link
              href="/dashboard/transaksi"
              className="flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold text-slate-800 transition-all duration-150 hover:bg-slate-50 active:scale-95 active:bg-slate-100"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0059AD] text-white">
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </span>
              Rekap
            </Link>

            <Link
              href="/dashboard/transaksi?new=1"
              className="flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold text-slate-800 transition-all duration-150 hover:bg-slate-50 active:scale-95 active:bg-slate-100"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0059AD] text-white">
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </span>
              Catat
            </Link>

            <Link
              href="/dashboard/produk"
              className="flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold text-slate-800 transition-all duration-150 hover:bg-slate-50 active:scale-95 active:bg-slate-100"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0059AD] text-white">
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </span>
              Produk
            </Link>
          </div>

          {/* Info Strip */}
          <Link
            href="/dashboard/billing"
            className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#EEF4FB] px-3 py-2 text-xs font-medium text-slate-700 transition active:scale-[0.99] active:bg-[#dce8f7]"
          >
            <span className="truncate">
              <span className="mr-1.5 font-bold text-[#0059AD]">INFO</span>
              Omzet bulan ini {mask(stats.omzetBulanIni)} · Laba {mask(stats.labaBulanIni)}
            </span>
            <span className="shrink-0 font-bold text-[#0059AD]">›</span>
          </Link>
        </div>

        {/* Promo / Banner Card Zuno Kios */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0059AD] to-[#0073DE] p-4 text-white shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-[#FFC107] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-900">
                Zuno Kios Pro
              </span>
              <h2 className="mt-1.5 text-base font-extrabold leading-snug">
                Catat Penjualan Konter Lebih Cepat!
              </h2>
              <p className="mt-0.5 text-xs text-blue-100">
                Pilih layanan di bawah untuk langsung input transaksi.
              </p>
            </div>
            <Link
              href="/dashboard/transaksi?new=1"
              className="shrink-0 rounded-xl bg-[#FFC107] px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
            >
              Catat →
            </Link>
          </div>
        </div>

        {/* Layanan Utama Grid (4 kolom circular icons) */}
        <div className="rounded-2xl bg-white p-4 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">Layanan Utama</h2>
            <Link
              href="/dashboard/layanan"
              className="rounded-full bg-[#EEF4FB] px-3 py-1 text-[11px] font-semibold text-[#0059AD] transition active:scale-95"
            >
              Atur Menu
            </Link>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {LAYANAN_UTAMA.map((svc) => (
              <Link
                key={svc.name}
                href={`/dashboard/transaksi?kategori=${encodeURIComponent(svc.name)}`}
                className="group flex flex-col items-center gap-1.5 text-center transition-transform duration-150 active:scale-90"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF4FB] p-3 transition group-hover:bg-[#0059AD]/15 group-active:bg-[#0059AD]/20">
                  <img
                    src={svc.icon}
                    alt={svc.name}
                    className="h-8 w-8 object-contain"
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-700">{svc.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Layanan Populer / PPOB */}
        <div className="rounded-2xl bg-white p-4 shadow-xs">
          <h2 className="mb-4 text-sm font-bold text-slate-900 sm:text-base">
            Tagihan &amp; Lainnya
          </h2>
          <div className="grid grid-cols-4 gap-3">
            {LAYANAN_LAINNYA.map((svc) => (
              <Link
                key={svc.name}
                href={`/dashboard/transaksi?kategori=${encodeURIComponent(svc.name)}`}
                className="group flex flex-col items-center gap-1.5 text-center transition-transform duration-150 active:scale-90"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF4FB] p-3 transition group-hover:bg-[#0059AD]/15 group-active:bg-[#0059AD]/20">
                  <img
                    src={svc.icon}
                    alt={svc.name}
                    className="h-8 w-8 object-contain"
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-700">{svc.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Grafik 7 Hari & Transaksi Terbaru */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Grafik 7 Hari</h2>
              <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#0059AD]" /> Omzet
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#FFC107]" /> Laba
                </span>
              </div>
            </div>
            <div className="flex h-36 items-end gap-2 border-b border-slate-100 pb-2 pt-2">
              {stats.days.map((d) => {
                const omzetPct = Math.round((d.omzet / stats.maxOmzet) * 100);
                const labaPct = Math.round((d.laba / stats.maxOmzet) * 100);
                return (
                  <div key={d.tgl} className="flex flex-1 flex-col items-center gap-1">
                    <div className="flex h-24 w-full items-end justify-center gap-1">
                      <div
                        className="w-2.5 rounded-t-full bg-[#0059AD]"
                        style={{ height: `${Math.max(omzetPct, d.omzet > 0 ? 8 : 4)}%` }}
                      />
                      <div
                        className="w-2.5 rounded-t-full bg-[#FFC107]"
                        style={{ height: `${Math.max(labaPct, d.laba > 0 ? 8 : 4)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-slate-400">{d.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Transaksi Terbaru</h2>
              <Link
                href="/dashboard/transaksi"
                className="text-xs font-semibold text-[#0059AD]"
              >
                Semua ›
              </Link>
            </div>
            {transaksi.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Belum ada transaksi tercatat.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {transaksi.slice(0, 4).map((t) => {
                  const icon = getLayananIcon(t.kategori);
                  const isPenjualan = t.jenis === 'penjualan';
                  return (
                    <li key={t.id} className="flex items-center justify-between gap-2 py-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {icon && (
                          <img
                            src={icon}
                            alt=""
                            className="h-8 w-8 rounded-full bg-[#EEF4FB] p-1.5 object-contain"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-800">
                            {t.kategori}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">
                            {t.nomor || t.tgl}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold ${
                          isPenjualan ? 'text-slate-900' : 'text-rose-600'
                        }`}
                      >
                        {isPenjualan ? '+' : '-'}
                        {mask(t.harga)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
