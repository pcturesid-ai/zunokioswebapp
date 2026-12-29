'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Transaksi } from '@/modules/transaksi/types';
import {
  formatRupiah,
  formatTanggalPendek,
  shiftDateIso,
  todayIso,
} from '@/lib/format';
import { LAYANAN_STANDAR, getLayananIcon } from '@/modules/layanan/constants';
import type { PlatformAnnouncement } from '@/modules/admin/types';
import { TIPE_DOMPET_LABEL, type Dompet } from '@/modules/dompet/types';

interface DashboardOverviewProps {
  transaksi: Transaksi[];
  dompetList?: Dompet[];
  kiosNama: string | null;
  isPlatformAdmin?: boolean;
  announcements?: PlatformAnnouncement[];
}

const ANNOUNCEMENT_TONE: Record<PlatformAnnouncement['variant'], string> = {
  info: 'border-sky-200 bg-sky-50 text-sky-900',
  promo: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  maintenance: 'border-rose-200 bg-rose-50 text-rose-900',
};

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
];

export function DashboardOverview({
  transaksi,
  dompetList = [],
  kiosNama,
  isPlatformAdmin = false,
  announcements = [],
}: DashboardOverviewProps) {
  const [hideAmount, setHideAmount] = useState(false);
  const [showAllLayanan, setShowAllLayanan] = useState(false);
  const today = todayIso();
  const [selectedDay, setSelectedDay] = useState<string>(today);
  const monthPrefix = today.slice(0, 7);

  const stats = useMemo(() => {
    let omzetHariIni = 0;
    let labaHariIni = 0;
    let pengeluaranHariIni = 0;
    let omzetBulanIni = 0;
    let labaBulanIni = 0;

    for (const t of transaksi) {
      const isPenjualan = t.jenis === 'penjualan';
      const laba = isPenjualan ? t.harga - t.modal : 0;

      if (t.tgl === today) {
        if (isPenjualan) {
          omzetHariIni += t.harga;
          labaHariIni += laba;
        } else {
          pengeluaranHariIni += t.harga;
        }
      }
      if (t.tgl.startsWith(monthPrefix) && isPenjualan) {
        omzetBulanIni += t.harga;
        labaBulanIni += laba;
      }
    }

    const days: { tgl: string; label: string; omzet: number; laba: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const iso = shiftDateIso(today, -i);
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

    return {
      omzetHariIni,
      labaHariIni,
      pengeluaranHariIni,
      omzetBulanIni,
      labaBulanIni,
      days,
      maxOmzet,
    };
  }, [transaksi, today, monthPrefix]);

  const activeDayStat =
    stats.days.find((d) => d.tgl === selectedDay) ?? stats.days[stats.days.length - 1];

  const mask = (value: number) => (hideAmount ? 'Rp ••••••' : formatRupiah(value));

  return (
    <div className="pb-6">
      {/* Top Blue Header */}
      <div className="bg-gradient-to-br from-[#0059AD] via-[#004D97] to-[#003D7A] px-4 pb-16 pt-5 text-white md:rounded-3xl md:px-6 md:pt-6">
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
            {isPlatformAdmin && (
              <Link
                href="/admin"
                aria-label="Dashboard Admin Panel"
                title="Dashboard Admin Panel"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#FFC107] shadow-xs transition hover:bg-[#132f57] active:scale-95"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </Link>
            )}
            <Link
              href="/dashboard/rekap"
              aria-label="Rekap & Kalender"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0059AD] shadow-xs transition hover:bg-blue-50 active:scale-95"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
            </Link>
            <Link
              href="/dashboard/billing"
              aria-label="Akun & Pengaturan"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFC107] text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="8" r="4.5" />
                <path d="M20 21a8 8 0 1 0-16 0" />
              </svg>
            </Link>
          </div>
        </div>
      </div>

      {/* Floating Cards */}
      <div className="mx-4 -mt-11 space-y-4 md:mx-0">
        {announcements.length > 0 && (
          <div className="space-y-2">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className={`rounded-2xl border px-4 py-3 text-xs shadow-sm ${ANNOUNCEMENT_TONE[ann.variant]}`}
              >
                <p className="font-extrabold">{ann.title}</p>
                <p className="mt-0.5 leading-relaxed opacity-90">{ann.body}</p>
              </div>
            ))}
          </div>
        )}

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
                  {hideAmount ? (
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                      <line x1="2" x2="22" y1="2" y2="22" />
                    </svg>
                  ) : (
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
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
                href="/dashboard/rekap"
                className="mt-1 inline-flex items-center text-xs font-semibold text-[#0059AD] hover:underline"
              >
                Detail ›
              </Link>
            </div>
          </div>

          {/* 3 Quick Action Pills */}
          <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
            <Link
              href="/dashboard/rekap"
              className="flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold text-slate-800 transition-all duration-150 hover:bg-slate-50 active:scale-95 active:bg-slate-100"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0059AD] text-white">
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M3 3v18h18" />
                  <path d="M8 16v-4M13 16V8M18 16v-6" />
                </svg>
              </span>
              Rekap
            </Link>

            <Link
              href="/dashboard/kasir"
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
            href="/dashboard/rekap"
            className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#EEF4FB] px-3 py-2 text-xs font-medium text-slate-700 transition active:scale-[0.99] active:bg-[#dce8f7]"
          >
            <span className="truncate">
              <span className="mr-1.5 font-bold text-[#0059AD]">INFO</span>
              {stats.pengeluaranHariIni > 0
                ? `Keluar hari ini ${mask(stats.pengeluaranHariIni)} · `
                : ''}
              Bulan ini: {mask(stats.omzetBulanIni)} (Laba {mask(stats.labaBulanIni)})
            </span>
            <span className="shrink-0 font-bold text-[#0059AD]">›</span>
          </Link>
        </div>

        {/* Dompet & Saldo Konter Strip */}
        {dompetList.length > 0 && (
          <div className="rounded-2xl bg-white p-4 shadow-xs">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Dompet &amp; Saldo</h2>
              <Link
                href="/dashboard/dompet"
                className="rounded-full bg-[#EEF4FB] px-3 py-1 text-[11px] font-semibold text-[#0059AD] transition active:scale-95"
              >
                Kelola / Mutasi ›
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {dompetList
                .filter((d) => d.aktif)
                .map((d) => (
                  <Link
                    key={d.id}
                    href="/dashboard/dompet"
                    className="min-w-[140px] shrink-0 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2.5 transition hover:border-[#0059AD]/50 active:scale-95"
                  >
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      {TIPE_DOMPET_LABEL[d.tipe]}
                    </p>
                    <p className="truncate text-xs font-extrabold text-slate-800">
                      {d.nama}
                    </p>
                    <p
                      className={`mt-1 text-sm font-extrabold tabular-nums ${
                        d.saldo < 0 ? 'text-rose-600' : 'text-[#0059AD]'
                      }`}
                    >
                      {mask(d.saldo)}
                    </p>
                  </Link>
                ))}
            </div>
          </div>
        )}

        {/* Promo / Banner Card Pengeluaran & Kasir Cepat */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0059AD] to-[#0073DE] p-4 text-white shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-[#FFC107] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-900">
                Kasir Konter
              </span>
              <h2 className="mt-1.5 text-base font-extrabold leading-snug">
                Ada Belanja Stok atau Biaya Konter?
              </h2>
              <p className="mt-0.5 text-xs text-blue-100">
                Catat pengeluaran supaya perhitungan arus kas tetap akurat.
              </p>
            </div>
            <Link
              href="/dashboard/kasir?jenis=pengeluaran"
              className="shrink-0 rounded-xl bg-[#FFC107] px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
            >
              + Keluar
            </Link>
          </div>
        </div>

        {/* Shortcut Stok Voucher Fisik & IMEI */}
        <Link
          href="/dashboard/stok-voucher"
          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-xs transition hover:border-[#0059AD]/50 active:scale-[0.99]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FB] text-[#0059AD]">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
                <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
                <path d="M7 9v6M10 9v6M14 9v6M17 9v6" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-slate-900">
                Stok Voucher Fisik &amp; IMEI
              </p>
              <p className="truncate text-[11px] text-slate-500">
                Scan barcode kamera, inject massal &amp; lacak SN terjual
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-[#EEF4FB] px-3 py-1 text-[11px] font-extrabold text-[#0059AD]">
            Buka ›
          </span>
        </Link>

        {/* Layanan Utama Grid */}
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
                href={`/dashboard/kasir?kategori=${encodeURIComponent(svc.name)}`}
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

        {/* Tagihan & Lainnya + Tombol Semua Layanan */}
        <div className="rounded-2xl bg-white p-4 shadow-xs">
          <h2 className="mb-4 text-sm font-bold text-slate-900 sm:text-base">
            Tagihan &amp; Lainnya
          </h2>
          <div className="grid grid-cols-4 gap-3">
            {LAYANAN_LAINNYA.map((svc) => (
              <Link
                key={svc.name}
                href={`/dashboard/kasir?kategori=${encodeURIComponent(svc.name)}`}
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

            <button
              type="button"
              onClick={() => setShowAllLayanan(true)}
              className="group flex flex-col items-center gap-1.5 text-center transition-transform duration-150 active:scale-90"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF4FB] text-[#0059AD] transition group-hover:bg-[#0059AD]/15">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                </svg>
              </div>
              <span className="text-[11px] font-semibold text-slate-700">Semua (24)</span>
            </button>
          </div>
        </div>

        {/* Grafik 7 Hari Interaktif & Transaksi Terbaru */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl bg-white p-4 shadow-xs">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Grafik 7 Hari</h2>
                {activeDayStat && (
                  <p className="text-[11px] font-semibold text-[#0059AD]">
                    {activeDayStat.label}: Omzet {mask(activeDayStat.omzet)} · Laba{' '}
                    {mask(activeDayStat.laba)}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2.5 text-[11px] font-medium text-slate-500">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#0059AD]" /> Omzet
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#FFC107]" /> Laba
                </span>
              </div>
            </div>

            <div className="flex h-36 items-end gap-1.5 border-b border-slate-100 pb-2 pt-3">
              {stats.days.map((d) => {
                const omzetPct = Math.round((d.omzet / stats.maxOmzet) * 100);
                const labaPct = Math.round((d.laba / stats.maxOmzet) * 100);
                const isSelected = activeDayStat?.tgl === d.tgl;
                return (
                  <button
                    key={d.tgl}
                    type="button"
                    onClick={() => setSelectedDay(d.tgl)}
                    className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1 transition active:scale-95 ${
                      isSelected ? 'bg-[#EEF4FB]' : 'hover:bg-slate-50'
                    }`}
                  >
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
                    <span
                      className={`text-[10px] font-bold ${
                        isSelected ? 'text-[#0059AD]' : 'text-slate-400'
                      }`}
                    >
                      {d.label}
                    </span>
                  </button>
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
                    <li key={t.id}>
                      <Link
                        href="/dashboard/transaksi"
                        className="flex items-center justify-between gap-2 py-2.5 transition active:bg-slate-50"
                      >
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
                              {t.ket || t.kategori}
                            </p>
                            <p className="truncate text-[11px] text-slate-400">
                              {t.nomor ? `${t.nomor} · ` : ''}
                              {t.tgl}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-xs font-extrabold tabular-nums ${
                            isPenjualan ? 'text-slate-900' : 'text-rose-600'
                          }`}
                        >
                          {isPenjualan ? '+' : '-'}
                          {mask(t.harga)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Modal Semua 24 Layanan */}
      {showAllLayanan && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[1px] sm:items-center sm:p-4"
          onClick={() => setShowAllLayanan(false)}
        >
          <div
            className="max-h-[82vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Semua Layanan Konter
                </h3>
                <p className="text-xs text-slate-500">
                  Pilih layanan untuk langsung catat transaksi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAllLayanan(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600 hover:bg-slate-200"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-4 gap-3 pb-4">
              {LAYANAN_STANDAR.map((svc) => (
                <Link
                  key={svc.nama}
                  href={`/dashboard/kasir?kategori=${encodeURIComponent(svc.nama)}`}
                  onClick={() => setShowAllLayanan(false)}
                  className="flex flex-col items-center gap-1.5 rounded-xl p-1.5 text-center transition active:scale-90 active:bg-slate-50"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF4FB] p-2.5">
                    <img
                      src={`/assets/icons/${svc.icon}.png`}
                      alt={svc.nama}
                      className="h-7 w-7 object-contain"
                    />
                  </div>
                  <span className="line-clamp-2 text-[10px] font-semibold leading-tight text-slate-700">
                    {svc.nama}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
