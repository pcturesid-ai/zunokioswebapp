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

    // Grafik 7 hari terakhir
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
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ringkasan Konter</h1>
          <p className="text-sm text-slate-500">Pantau omzet, laba, dan arus kas harian.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHideAmount((v) => !v)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            {hideAmount ? '👁️ Tampilkan Nominal' : '🙈 Sembunyikan Nominal'}
          </button>
          <Link
            href="/dashboard/transaksi"
            className="rounded-xl bg-brand-blue px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-blue-dark"
          >
            + Catat Transaksi
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Omzet Hari Ini</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{mask(stats.omzetHariIni)}</p>
          <p className="mt-1 text-xs text-slate-500">{stats.countHariIni} transaksi hari ini</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-xs">
          <p className="text-xs font-medium text-emerald-700">Laba Bersih Hari Ini</p>
          <p className="mt-2 text-2xl font-bold text-emerald-800">{mask(stats.labaHariIni)}</p>
          <p className="mt-1 text-xs text-emerald-700/80">
            Bulan ini: {mask(stats.labaBulanIni)}
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 shadow-xs">
          <p className="text-xs font-medium text-rose-700">Pengeluaran Hari Ini</p>
          <p className="mt-2 text-2xl font-bold text-rose-800">
            {mask(stats.pengeluaranHariIni)}
          </p>
          <p className="mt-1 text-xs text-rose-700/80">Biaya stok &amp; operasional</p>
        </div>

        <div className="rounded-2xl border border-brand-blue/20 bg-brand-blue/5 p-5 shadow-xs">
          <p className="text-xs font-medium text-brand-blue">Omzet Bulan Ini</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{mask(stats.omzetBulanIni)}</p>
          <p className="mt-1 text-xs text-slate-600">Total penjualan bulan berjalan</p>
        </div>
      </div>

      {/* Grafik 7 Hari & Transaksi Terbaru */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Grafik 7 Hari Terakhir</h2>
              <p className="text-xs text-slate-500">Perbandingan omzet &amp; laba harian</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand-blue" /> Omzet
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand-yellow" /> Laba
              </span>
            </div>
          </div>

          <div className="flex h-48 items-end gap-2 pt-4">
            {stats.days.map((d) => {
              const omzetPct = Math.round((d.omzet / stats.maxOmzet) * 100);
              const labaPct = Math.round((d.laba / stats.maxOmzet) * 100);
              return (
                <div key={d.tgl} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex h-36 w-full items-end justify-center gap-1">
                    <div
                      title={`Omzet: ${formatRupiah(d.omzet)}`}
                      className="w-3 rounded-t-md bg-brand-blue transition-all sm:w-4"
                      style={{ height: `${Math.max(omzetPct, d.omzet > 0 ? 6 : 2)}%` }}
                    />
                    <div
                      title={`Laba: ${formatRupiah(d.laba)}`}
                      className="w-3 rounded-t-md bg-brand-yellow transition-all sm:w-4"
                      style={{ height: `${Math.max(labaPct, d.laba > 0 ? 6 : 2)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Transaksi Terbaru</h2>
            <Link
              href="/dashboard/transaksi"
              className="text-xs font-semibold text-brand-blue hover:underline"
            >
              Lihat semua
            </Link>
          </div>

          {transaksi.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center">
              <p className="text-sm font-medium text-slate-600">Belum ada transaksi</p>
              <p className="mt-1 text-xs text-slate-400">
                Catat penjualan atau pengeluaran pertamamu.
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
                          className="h-8 w-8 shrink-0 rounded-lg object-contain"
                        />
                      ) : (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-500">
                          {t.kategori.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {t.kategori}
                        </p>
                        <p className="truncate text-xs text-slate-500">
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
                        <p className="text-[11px] text-emerald-600">
                          Laba {mask(t.harga - t.modal)}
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
