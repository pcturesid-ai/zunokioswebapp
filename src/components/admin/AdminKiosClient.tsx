'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import type { AdminActionState, AdminPlanRow, AdminTenantRow } from '@/modules/admin/types';
import {
  manageSubscriptionAction,
  quickExtendKiosAction,
  toggleSuspendKiosAction,
  updateKiosMetaAction,
} from '@/modules/admin/actions';
import { formatRupiah } from '@/lib/format';
import {
  downloadCsvFile,
  formatShortIdDate,
  getTenantBadge,
  toWaNumber,
} from './adminUtils';

interface AdminKiosClientProps {
  tenants: AdminTenantRow[];
  plans: AdminPlanRow[];
}

const initialActionState: AdminActionState = {};
type StatusFilter = 'all' | 'active' | 'trial' | 'expired' | 'suspended';

export function AdminKiosClient({ tenants, plans }: AdminKiosClientProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selected, setSelected] = useState<AdminTenantRow | null>(null);
  const [modalTab, setModalTab] = useState<'sub' | 'profile'>('sub');
  const [notice, setNotice] = useState<string | null>(null);

  const [subState, subAction, isSavingSub] = useActionState(
    manageSubscriptionAction,
    initialActionState,
  );
  const [metaState, metaAction, isSavingMeta] = useActionState(
    updateKiosMetaAction,
    initialActionState,
  );

  useEffect(() => {
    if (subState.success) {
      setNotice(subState.success);
      setSelected(null);
    }
  }, [subState]);

  useEffect(() => {
    if (metaState.success) {
      setNotice(metaState.success);
      setSelected(null);
    }
  }, [metaState]);

  const enriched = useMemo(
    () =>
      tenants.map((t) => ({
        ...t,
        badge: getTenantBadge({
          isSuspended: t.is_suspended,
          status: t.sub_status,
          daysLeft: t.days_left,
          currentPeriodEnd: t.current_period_end,
        }),
      })),
    [tenants],
  );

  const counts = useMemo(() => {
    const c = { all: enriched.length, active: 0, trial: 0, expired: 0, suspended: 0 };
    for (const row of enriched) c[row.badge.category] += 1;
    return c;
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter((t) => {
      if (statusFilter !== 'all' && t.badge.category !== statusFilter) return false;
      if (!q) return true;
      return (
        t.nama.toLowerCase().includes(q) ||
        t.owner_email.toLowerCase().includes(q) ||
        t.no_wa.toLowerCase().includes(q) ||
        t.plan_name.toLowerCase().includes(q)
      );
    });
  }, [enriched, statusFilter, query]);

  const handleExportCsv = () => {
    downloadCsvFile(
      `zuno-kios-tenants-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'ID Kios',
        'Nama Kios',
        'Email Owner',
        'No WA',
        'Paket',
        'Status',
        'Berakhir',
        'Sisa Hari',
        'Jumlah Kasir',
        'Jumlah Produk',
        'Jumlah Transaksi',
        'Omzet GMV (Rp)',
        'Catatan Admin',
      ],
      filtered.map((t) => [
        t.kios_id,
        t.nama,
        t.owner_email,
        t.no_wa,
        t.plan_name,
        t.badge.label,
        t.current_period_end ? formatShortIdDate(t.current_period_end) : '-',
        t.days_left,
        t.member_count,
        t.produk_count,
        t.tx_count,
        t.gmv_idr,
        t.catatan_admin,
      ]),
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            Manajemen Kios (Tenant)
          </h1>
          <p className="text-xs text-slate-500">
            Kelola masa aktif langganan, suspend kios, pantau omzet, dan hubungi pemilik konter.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#0059AD]/25 bg-[#EEF4FB] px-3.5 py-2 text-xs font-extrabold text-[#0059AD] transition hover:bg-[#dce8f7] active:scale-95"
        >
          <span>↓</span>
          <span>Ekspor CSV ({filtered.length})</span>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800"
        >
          <span>✓ {notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-bold">
            ×
          </button>
        </div>
      )}

      {/* Search & Filter Pills */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
          <svg className="h-4 w-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama kios, email owner, no. WA, atau paket..."
            className="w-full bg-transparent text-xs font-medium text-slate-800 outline-none placeholder:text-slate-400 sm:text-sm"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {(
            [
              { key: 'all', label: `Semua (${counts.all})` },
              { key: 'active', label: `Aktif (${counts.active})` },
              { key: 'trial', label: `Trial (${counts.trial})` },
              { key: 'expired', label: `Kedaluwarsa (${counts.expired})` },
              { key: 'suspended', label: `Suspended (${counts.suspended})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                statusFilter === tab.key
                  ? 'bg-[#0059AD] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tenant List (Responsive Table on Desktop, Cards on Mobile) */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center shadow-xs">
          <p className="text-sm font-bold text-slate-700">Tidak ada kios yang cocok</p>
          <p className="mt-1 text-xs text-slate-400">
            Coba ubah filter status atau kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs">
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Kios &amp; Owner</th>
                  <th className="px-4 py-3">Status &amp; Paket</th>
                  <th className="px-4 py-3">Berakhir</th>
                  <th className="px-4 py-3 text-right">Penggunaan</th>
                  <th className="px-4 py-3 text-right">Omzet (GMV)</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((t) => {
                  const wa = toWaNumber(t.no_wa);
                  return (
                    <tr key={t.kios_id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="text-sm font-extrabold text-slate-900">{t.nama}</p>
                        <p className="text-[11px] text-slate-500">{t.owner_email}</p>
                        {t.no_wa && (
                          <p className="text-[10px] font-medium text-emerald-700">WA: {t.no_wa}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${t.badge.tone}`}>
                          {t.badge.label}
                        </span>
                        <p className="mt-1 text-[11px] font-semibold text-slate-600">
                          {t.plan_name}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        <p className="font-bold">{formatShortIdDate(t.current_period_end)}</p>
                        <p className="text-[10px] text-slate-400">
                          Trx terakhir: {t.last_tx_tgl ? formatShortIdDate(t.last_tx_tgl) : '-'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-slate-600">
                        <p>
                          <strong>{t.tx_count}</strong> trx · <strong>{t.produk_count}</strong> produk
                        </p>
                        <p className="text-[10px] text-slate-400">{t.member_count} anggota</p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold tabular-nums text-slate-900">
                        {formatRupiah(t.gmv_idr)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          {wa && (
                            <a
                              href={`https://wa.me/${wa}?text=${encodeURIComponent(`Halo Owner ${t.nama}, `)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              WA
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSelected(t);
                              setModalTab('sub');
                            }}
                            className="rounded-lg bg-[#0059AD] px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#004587] active:scale-95"
                          >
                            Kelola
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="divide-y divide-slate-100 lg:hidden">
            {filtered.map((t) => {
              const wa = toWaNumber(t.no_wa);
              return (
                <div key={t.kios_id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-slate-900">{t.nama}</p>
                      <p className="truncate text-[11px] text-slate-500">{t.owner_email}</p>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                        {t.plan_name} · Berakhir {formatShortIdDate(t.current_period_end)}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${t.badge.tone}`}>
                      {t.badge.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-[11px]">
                    <div>
                      <p className="text-slate-400">Produk</p>
                      <p className="font-extrabold text-slate-800">{t.produk_count}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Transaksi</p>
                      <p className="font-extrabold text-slate-800">{t.tx_count}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Omzet</p>
                      <p className="truncate font-extrabold text-[#0059AD]">
                        {formatRupiah(t.gmv_idr)}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}?text=${encodeURIComponent(`Halo Owner ${t.nama}, `)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700"
                      >
                        Chat WA
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(t);
                        setModalTab('sub');
                      }}
                      className="flex-1 rounded-xl bg-[#0059AD] py-2 text-xs font-extrabold text-white transition hover:bg-[#004587] active:scale-95"
                    >
                      Kelola Kios &amp; Langganan
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal Kelola Kios */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 backdrop-blur-[1px] sm:items-center sm:p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {selected.nama}
                </h2>
                <p className="text-xs text-slate-500">{selected.owner_email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600"
              >
                ×
              </button>
            </div>

            {/* 1-Click Quick Renewal Presets */}
            <div className="mt-4 rounded-2xl bg-[#EEF4FB] p-3">
              <p className="mb-2 text-[11px] font-extrabold text-[#0059AD]">
                Aksi Cepat Perpanjangan
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: '+30 Hari Lunas', days: 30, amount: selected.monthly_price_idr, status: 'active', invoice: 'true' },
                  { label: '+90 Hari Lunas', days: 90, amount: selected.monthly_price_idr * 3, status: 'active', invoice: 'true' },
                  { label: '+365 Hari Lunas', days: 365, amount: selected.monthly_price_idr * 12, status: 'active', invoice: 'true' },
                  { label: 'Reset Trial 14 Hr', days: 14, amount: 0, status: 'trialing', invoice: 'false' },
                ].map((preset) => (
                  <form
                    key={preset.label}
                    action={async (fd) => {
                      await quickExtendKiosAction(fd);
                      setNotice(`Berhasil menjalankan: ${preset.label} untuk ${selected.nama}`);
                      setSelected(null);
                    }}
                  >
                    <input type="hidden" name="kiosId" value={selected.kios_id} />
                    <input type="hidden" name="planId" value={selected.plan_id ?? ''} />
                    <input type="hidden" name="days" value={preset.days} />
                    <input type="hidden" name="amountIdr" value={preset.amount} />
                    <input type="hidden" name="status" value={preset.status} />
                    <input type="hidden" name="recordInvoice" value={preset.invoice} />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-white px-2.5 py-2 text-[11px] font-extrabold text-[#0059AD] shadow-xs transition hover:bg-[#0059AD] hover:text-white active:scale-95"
                    >
                      {preset.label}
                    </button>
                  </form>
                ))}
              </div>
            </div>

            {/* Modal Tabs */}
            <div className="mt-4 flex gap-2 border-b border-slate-100 pb-2">
              <button
                type="button"
                onClick={() => setModalTab('sub')}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold ${
                  modalTab === 'sub' ? 'bg-[#0059AD] text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Langganan &amp; Paket
              </button>
              <button
                type="button"
                onClick={() => setModalTab('profile')}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold ${
                  modalTab === 'profile' ? 'bg-[#0059AD] text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Profil &amp; Suspend
              </button>
            </div>

            {modalTab === 'sub' ? (
              <form action={subAction} className="mt-4 space-y-3">
                <input type="hidden" name="kiosId" value={selected.kios_id} />
                {subState.error && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    {subState.error}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Paket</label>
                    <select
                      name="planId"
                      defaultValue={selected.plan_id ?? plans[0]?.id ?? ''}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({formatRupiah(p.monthly_price_idr)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Status</label>
                    <select
                      name="status"
                      defaultValue={selected.sub_status}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                    >
                      <option value="active">Aktif</option>
                      <option value="trialing">Trial</option>
                      <option value="past_due">Kedaluwarsa (Past Due)</option>
                      <option value="canceled">Dibatalkan</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Tambah Hari (+ / -)
                    </label>
                    <input
                      type="number"
                      name="addDays"
                      defaultValue={0}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Atau Tanggal Berakhir
                    </label>
                    <input
                      type="date"
                      name="customEnd"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-3 space-y-2.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <input type="checkbox" name="recordInvoice" className="h-4 w-4 rounded accent-[#0059AD]" />
                    Catat sebagai Invoice Pembayaran
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      name="amountIdr"
                      min={0}
                      defaultValue={selected.monthly_price_idr}
                      placeholder="Nominal (Rp)"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none"
                    />
                    <input
                      type="text"
                      name="metodeBayar"
                      defaultValue="Transfer Manual / WA"
                      placeholder="Metode bayar"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    name="catatan"
                    placeholder="Catatan invoice (opsional)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSavingSub}
                  className="w-full rounded-xl bg-[#0059AD] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#004587] active:scale-[0.98] disabled:opacity-60"
                >
                  {isSavingSub ? 'Menyimpan...' : 'Simpan Perubahan Langganan'}
                </button>
              </form>
            ) : (
              <div className="mt-4 space-y-3">
                <form action={metaAction} className="space-y-3">
                  <input type="hidden" name="kiosId" value={selected.kios_id} />
                  {metaState.error && (
                    <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                      {metaState.error}
                    </p>
                  )}

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Nama Kios</label>
                    <input
                      type="text"
                      name="nama"
                      required
                      maxLength={80}
                      defaultValue={selected.nama}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">No. WhatsApp Owner</label>
                    <input
                      type="text"
                      name="noWa"
                      defaultValue={selected.no_wa}
                      placeholder="Contoh: 0812xxxxxxxx"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Catatan Admin Internal
                    </label>
                    <textarea
                      name="catatanAdmin"
                      rows={3}
                      defaultValue={selected.catatan_admin}
                      placeholder="Catatan internal hanya terlihat oleh Super Admin..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#0059AD]"
                    />
                  </div>

                  <label className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2.5 text-xs font-bold text-rose-700">
                    <input
                      type="checkbox"
                      name="isSuspended"
                      defaultChecked={selected.is_suspended}
                      className="h-4 w-4 rounded accent-rose-600"
                    />
                    Suspend / Bekukan Kios ini (read-only)
                  </label>

                  <button
                    type="submit"
                    disabled={isSavingMeta}
                    className="w-full rounded-xl bg-[#0059AD] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#004587] active:scale-[0.98] disabled:opacity-60"
                  >
                    {isSavingMeta ? 'Menyimpan...' : 'Simpan Profil Kios'}
                  </button>
                </form>

                <form
                  action={async (fd) => {
                    await toggleSuspendKiosAction(fd);
                    setNotice(
                      selected.is_suspended
                        ? `Suspend dibuka untuk kios ${selected.nama}`
                        : `Kios ${selected.nama} disuspend`,
                    );
                    setSelected(null);
                  }}
                >
                  <input type="hidden" name="kiosId" value={selected.kios_id} />
                  <input type="hidden" name="nama" value={selected.nama} />
                  <input type="hidden" name="noWa" value={selected.no_wa} />
                  <input type="hidden" name="catatanAdmin" value={selected.catatan_admin} />
                  <input type="hidden" name="nextSuspend" value={String(!selected.is_suspended)} />
                  <button
                    type="submit"
                    className={`w-full rounded-xl border py-2 text-xs font-extrabold transition active:scale-[0.98] ${
                      selected.is_suspended
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'border-rose-200 bg-white text-rose-600 hover:bg-rose-50'
                    }`}
                  >
                    {selected.is_suspended ? 'Buka Suspend Sekarang' : 'Suspend Cepat'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
