'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Transaksi } from '@/modules/transaksi/types';
import { formatRupiah, formatTanggalPendek, todayIso } from '@/lib/format';
import { getLayananIcon } from '@/modules/layanan/constants';

interface DashboardOverviewProps {
  transaksi: Transaksi[];
}

export function DashboardOverview({ transaksi }: DashboardOverviewProps) {
  const [hideAmount, setHideAmount] = useState(false);

  const today = todayIso();
  const monthPrefix = today.slice(0, 7);

  const stats = useMemo(() => {
    let omzetHariIni = 0;
    let labaHariIni = 0;
    let pengeluaranHariIni = 0;
    let omzetBulanIni = 0;
    let labaBulanIni = 0;
    let countHariIni = 0;

    for (const t of transaksi) {
      const isPenjualan = t.jenis === 'penjualan';
      const laba = isPenjualan ? t.harga - t.modal : 0;

      if (t.tgl === today) {
        countHariIni += 1;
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

    return {
      omzetHariIni,
      labaHariIni,
      pengeluaranHariIni,
      omzetBulanIni,
      labaBulanIni,
      countHariIni,
      days,
      maxOmzet,
    };
  }, [transaksi, today, monthPrefix]);

  const mask = (value: number) => (hideAmount ? 'Rp ••••••' : formatRupiah(value));

  return (
    <div className="space-y-5">
      {/* Hero Summary Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0059AD] via-[#004C94] to-[#003468] p-5 text-white shadow-lg shadow-brand-blue/20 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 left-1/3 h-36 w-36 rounded-full bg-brand-yellow/15 blur-2xl" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-blue-100">Omzet Hari Ini</span>
              <button
                type="button"
                onClick={() => setHideAmount((v) => !v)}
                aria-label={hideAmount ? 'Tampilkan nominal' : 'Sembunyikan nominal'}
                className="rounded-lg bg-white/10 p-1 text-blue-100 transition hover:bg-white/20"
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

            <p className="mt-1.5 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {mask(stats.omzetHariIni)}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-1 font-semibold text-emerald-100 ring-1 ring-emerald-300/30">
                Laba: {mask(stats.labaHariIni)}
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-1 font-medium text-blue-100">
                {stats.countHariIni} transaksi
              </span>
            </div>
          </div>

          <Link
            href="/dashboard/transaksi"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-yellow px-5 py-3 text-sm font-bold text-slate-900 shadow-sm transition hover:brightness-95"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Catat Transaksi
          </Link>
        </div>
      </div>

      {/* Compact 2-Column Metric Grid */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Laba Bulan Ini
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-emerald-600 sm:text-xl">
            {mask(stats.labaBulanIni)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Profit bersih</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Omzet Bulan Ini
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-slate-900 sm:text-xl">
            {mask(stats.omzetBulanIni)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Total penjualan</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Pengeluaran
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-rose-600 sm:text-xl">
            {mask(stats.pengeluaranHariIni)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Hari ini</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Total Catatan
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-brand-blue sm:text-xl">
            {transaksi.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Riwayat tersimpan</p>
        </div>
      </div>

      {/* Grafik 7 Hari & Transaksi Terbaru */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Grafik 7 Hari Terakhir
              </h2>
              <p className="text-xs text-slate-500">Perbandingan omzet &amp; laba harian</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-blue" /> Omzet
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-yellow" /> Laba
              </span>
            </div>
          </div>

          <div className="flex h-44 items-end gap-2 border-b border-slate-100 pb-2 pt-4">
            {stats.days.map((d) => {
              const omzetPct = Math.round((d.omzet / stats.maxOmzet) * 100);
              const labaPct = Math.round((d.laba / stats.maxOmzet) * 100);
              return (
                <div key={d.tgl} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex h-32 w-full items-end justify-center gap-1">
                    <div
                      title={`Omzet: ${formatRupiah(d.omzet)}`}
                      className="w-2.5 rounded-t-full bg-brand-blue transition-all sm:w-3.5"
                      style={{ height: `${Math.max(omzetPct, d.omzet > 0 ? 8 : 3)}%` }}
                    />
                    <div
                      title={`Laba: ${formatRupiah(d.laba)}`}
                      className="w-2.5 rounded-t-full bg-brand-yellow transition-all sm:w-3.5"
                      style={{ height: `${Math.max(labaPct, d.laba > 0 ? 8 : 3)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-400">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Transaksi Terbaru
            </h2>
            <Link
              href="/dashboard/transaksi"
              className="text-xs font-semibold text-brand-blue hover:underline"
            >
              Lihat semua →
            </Link>
          </div>

          {transaksi.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 1V2l-1 1-3-2-3 2-3-2-3 2-3-2Z" />
                  <path d="M8 10h8M8 14h5" />
                </svg>
              </div>
              <p className="mt-2.5 text-xs font-semibold text-slate-700">
                Belum ada transaksi
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Klik tombol Catat Transaksi untuk mulai.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {transaksi.slice(0, 5).map((t) => {
                const icon = getLayananIcon(t.kategori);
                const isPenjualan = t.jenis === 'penjualan';
                return (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      {icon ? (
                        <img
                          src={icon}
                          alt={t.kategori}
                          className="h-9 w-9 shrink-0 rounded-xl bg-slate-50 object-contain p-1 ring-1 ring-slate-100"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-500">
                          {t.kategori.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {t.kategori}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {t.nomor ? `${t.nomor} · ` : ''}
                          {t.tgl}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`text-sm font-bold ${
                          isPenjualan ? 'text-slate-900' : 'text-rose-600'
                        }`}
                      >
                        {isPenjualan ? '+' : '-'}
                        {mask(t.harga)}
                      </p>
                      {isPenjualan && (
                        <p className="text-[11px] font-medium text-emerald-600">
                          +{mask(t.harga - t.modal)}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
