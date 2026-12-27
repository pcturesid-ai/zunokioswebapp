'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { AdminAuditLog, AdminOverviewData } from '@/modules/admin/types';
import { quickExtendKiosAction } from '@/modules/admin/actions';
import { formatRupiah, formatTanggalWaktuWib } from '@/lib/format';
import { formatDayMonthWib, formatShortIdDate, getTenantBadge, toWaNumber } from './adminUtils';

interface AdminOverviewClientProps {
  overview: AdminOverviewData;
  auditLogs: AdminAuditLog[];
  platformName: string;
}

type TrendMetric = 'gmv_idr' | 'tx_count' | 'paid_idr';

export function AdminOverviewClient({
  overview,
  auditLogs,
  platformName,
}: AdminOverviewClientProps) {
  const [metric, setMetric] = useState<TrendMetric>('gmv_idr');
  const [selectedDay, setSelectedDay] = useState<string | null>(
    overview.daily_trend[overview.daily_trend.length - 1]?.tgl ?? null,
  );

  const maxMetric = useMemo(() => {
    const vals = overview.daily_trend.map((d) => Number(d[metric] ?? 0));
    return Math.max(1, ...vals);
  }, [overview.daily_trend, metric]);

  const activePoint =
    overview.daily_trend.find((d) => d.tgl === selectedDay) ??
    overview.daily_trend[overview.daily_trend.length - 1] ??
    null;

  const metricLabel: Record<TrendMetric, string> = {
    gmv_idr: 'Omzet Kios (GMV)',
    tx_count: 'Jumlah Transaksi',
    paid_idr: 'Pendapatan Langganan',
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#0B1F3A] via-[#004D97] to-[#0059AD] p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FFC107]">
              Pusat Kontrol SaaS · {platformName}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
              Ringkasan Platform
            </h1>
            <p className="mt-1 text-xs text-blue-100">
              Pantau pertumbuhan kios, pendapatan langganan, tagihan tertunda, dan aktivitas sistem secara real-time.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/kios"
              className="rounded-xl bg-[#FFC107] px-4 py-2 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
            >
              Kelola Kios ({overview.total_kios})
            </Link>
            <Link
              href="/admin/pembayaran"
              className="rounded-xl bg-white/15 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/25 active:scale-95"
            >
              Catat Pembayaran
            </Link>
          </div>
        </div>
      </div>

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100">
          <p className="text-xs font-semibold text-slate-500">MRR Aktif</p>
          <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-[#0059AD]">
            {formatRupiah(overview.mrr_idr)}
          </p>
          <p className="mt-1.5 text-[11px] text-slate-500">
            Bulan ini masuk:{' '}
            <strong className="text-emerald-700">
              {formatRupiah(overview.revenue_month_idr)}
            </strong>
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Total Pendapatan</p>
            {overview.pending_invoices_count > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                {overview.pending_invoices_count} pending
              </span>
            )}
          </div>
          <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-slate-900">
            {formatRupiah(overview.revenue_total_idr)}
          </p>
          <Link
            href="/admin/pembayaran"
            className="mt-1.5 inline-block text-[11px] font-bold text-[#0059AD] hover:underline"
          >
            Lihat riwayat invoice →
          </Link>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100">
          <p className="text-xs font-semibold text-slate-500">Total Kios Terdaftar</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <p className="text-2xl font-extrabold tabular-nums text-slate-900">
              {overview.total_kios}
            </p>
            <span className="text-[11px] font-semibold text-slate-400">
              · {overview.total_users} user ({overview.new_users_7d} baru 7h)
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
              {overview.active_kios} Aktif
            </span>
            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-700">
              {overview.trial_kios} Trial
            </span>
            {overview.expired_kios > 0 && (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                {overview.expired_kios} Expired
              </span>
            )}
            {overview.suspended_kios > 0 && (
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700">
                {overview.suspended_kios} Suspend
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100">
          <p className="text-xs font-semibold text-slate-500">Volume Platform (GMV)</p>
          <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-slate-900">
            {formatRupiah(overview.platform_gmv_month)}
          </p>
          <p className="mt-1.5 text-[11px] text-slate-500">
            <strong>{overview.platform_tx_today}</strong> trx hari ini ·{' '}
            {overview.platform_tx_total.toLocaleString('id-ID')} total ·{' '}
            {overview.platform_produk_total.toLocaleString('id-ID')} produk
          </p>
        </div>
      </div>

      {/* Interactive 14-Day Chart */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Tren 14 Hari Terakhir
            </h2>
            <p className="text-[11px] text-slate-500">
              Ketuk batang grafik untuk melihat detail tanggal
            </p>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {(['gmv_idr', 'tx_count', 'paid_idr'] as TrendMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                  metric === m
                    ? 'bg-[#0059AD] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {metricLabel[m]}
              </button>
            ))}
          </div>
        </div>

        {activePoint && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-[#EEF4FB] px-3.5 py-2 text-xs">
            <span className="font-extrabold text-[#0059AD]">
              {formatShortIdDate(activePoint.tgl)}
            </span>
            <span className="text-slate-600">
              GMV: <strong>{formatRupiah(activePoint.gmv_idr)}</strong>
            </span>
            <span className="text-slate-600">
              Transaksi: <strong>{activePoint.tx_count}</strong>
            </span>
            <span className="text-slate-600">
              Billing Lunas: <strong className="text-emerald-700">{formatRupiah(activePoint.paid_idr)}</strong>
            </span>
            <span className="text-slate-600">
              Kios Baru: <strong>{activePoint.new_kios}</strong>
            </span>
          </div>
        )}

        <div className="mt-4 flex h-44 items-end gap-1.5 overflow-x-auto pt-4">
          {overview.daily_trend.map((point) => {
            const val = Number(point[metric] ?? 0);
            const pct = Math.max(val > 0 ? 8 : 3, Math.round((val / maxMetric) * 100));
            const isSelected = activePoint?.tgl === point.tgl;
            return (
              <button
                key={point.tgl}
                type="button"
                onClick={() => setSelectedDay(point.tgl)}
                className="group flex min-w-[26px] flex-1 flex-col items-center justify-end gap-1.5 h-full"
              >
                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full max-w-[30px] rounded-t-lg transition-all duration-200 ${
                      isSelected
                        ? 'bg-[#FFC107] ring-2 ring-[#0059AD]/20'
                        : val > 0
                          ? 'bg-[#0059AD] group-hover:bg-[#004587]'
                          : 'bg-slate-200'
                    }`}
                  />
                </div>
                <span
                  className={`text-[10px] font-bold tabular-nums ${
                    isSelected ? 'text-[#0059AD]' : 'text-slate-400'
                  }`}
                >
                  {formatDayMonthWib(point.tgl)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom 2-Column Grid: Action Queue & Audit Logs */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Perlu Tindakan / Segera Jatuh Tempo */}
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Perlu Tindakan / Jatuh Tempo
              </h2>
              <p className="text-[11px] text-slate-500">
                Kios suspend, kedaluwarsa, atau habis ≤ 5 hari
              </p>
            </div>
            <Link
              href="/admin/kios"
              className="text-xs font-bold text-[#0059AD] hover:underline"
            >
              Semua Kios →
            </Link>
          </div>

          {overview.expiring_soon.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-bold text-emerald-700">
                Semua kios dalam kondisi aman
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Tidak ada kios yang suspend atau segera jatuh tempo dalam 5 hari ke depan.
              </p>
            </div>
          ) : (
            <div className="mt-2 divide-y divide-slate-100">
              {overview.expiring_soon.map((k) => {
                const badge = getTenantBadge({
                  isSuspended: k.is_suspended,
                  status: k.status,
                  daysLeft: k.days_left,
                  currentPeriodEnd: k.current_period_end,
                });
                const wa = toWaNumber(k.no_wa);
                const waMsg = encodeURIComponent(
                  `Halo Owner ${k.kios_nama}, masa aktif langganan Zuno Kios kamu (${k.plan_name}) ${
                    k.days_left < 0
                      ? 'sudah berakhir'
                      : `tinggal ${Math.max(0, k.days_left)} hari`
                  }. Balas pesan ini jika ingin perpanjang ya.`,
                );
                return (
                  <div
                    key={k.kios_id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-extrabold text-slate-900">
                          {k.kios_nama}
                        </p>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${badge.tone}`}>
                          {badge.label}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-slate-500">
                        {k.owner_email} · {k.plan_name} · Berakhir {formatShortIdDate(k.current_period_end)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {wa && (
                        <a
                          href={`https://wa.me/${wa}?text=${waMsg}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                        >
                          WA
                        </a>
                      )}
                      <form action={quickExtendKiosAction}>
                        <input type="hidden" name="kiosId" value={k.kios_id} />
                        <input type="hidden" name="days" value="30" />
                        <input type="hidden" name="amountIdr" value={k.monthly_price_idr} />
                        <input type="hidden" name="recordInvoice" value="true" />
                        <input type="hidden" name="status" value="active" />
                        <button
                          type="submit"
                          className="rounded-lg bg-[#0059AD] px-2.5 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#004587] active:scale-95"
                        >
                          +30 Hari (Lunas)
                        </button>
                      </form>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Audit Log Terbaru */}
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Audit Log Admin Terbaru
              </h2>
              <p className="text-[11px] text-slate-500">
                Rekam jejak perubahan langganan, paket &amp; sistem
              </p>
            </div>
            <Link
              href="/admin/pengumuman#audit"
              className="text-xs font-bold text-[#0059AD] hover:underline"
            >
              Semua Log →
            </Link>
          </div>

          {auditLogs.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              Belum ada aktivitas admin yang tercatat.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100">
              {auditLogs.slice(0, 8).map((log) => (
                <li key={log.id} className="py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-800">
                      {log.summary}
                    </p>
                    <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-slate-600">
                      {log.action}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-400">
                    {log.admin_email || 'Admin'} · {formatTanggalWaktuWib(log.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
