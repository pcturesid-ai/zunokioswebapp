'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import type {
  AdminActionState,
  AdminInvoiceRow,
  AdminPlanRow,
  AdminTenantRow,
  InvoiceStatus,
} from '@/modules/admin/types';
import {
  recordManualInvoiceAction,
  resolveInvoiceAction,
  savePlanAction,
  togglePlanActiveAction,
} from '@/modules/admin/actions';
import { formatRupiah, formatTanggalWaktuWib } from '@/lib/format';
import { downloadCsvFile } from './adminUtils';

interface AdminPembayaranClientProps {
  invoices: AdminInvoiceRow[];
  tenants: AdminTenantRow[];
  plans: AdminPlanRow[];
}

const initialState: AdminActionState = {};

const INVOICE_BADGE: Record<InvoiceStatus, string> = {
  paid: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-amber-100 text-amber-800',
  expired: 'bg-slate-200 text-slate-600',
  failed: 'bg-rose-100 text-rose-700',
};

export function AdminPembayaranClient({
  invoices,
  tenants,
  plans,
}: AdminPembayaranClientProps) {
  const [tab, setTab] = useState<'invoices' | 'plans'>('invoices');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [editingPlan, setEditingPlan] = useState<AdminPlanRow | 'new' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [invState, invAction, isSavingInv] = useActionState(
    recordManualInvoiceAction,
    initialState,
  );
  const [planState, planAction, isSavingPlan] = useActionState(
    savePlanAction,
    initialState,
  );

  useEffect(() => {
    if (invState.success) {
      setNotice(invState.success);
      setShowAddInvoice(false);
    }
  }, [invState]);

  useEffect(() => {
    if (planState.success) {
      setNotice(planState.success);
      setEditingPlan(null);
    }
  }, [planState]);

  const filteredInvoices = useMemo(
    () =>
      statusFilter === 'all'
        ? invoices
        : invoices.filter((i) => i.status === statusFilter),
    [invoices, statusFilter],
  );

  const totals = useMemo(() => {
    let paid = 0;
    let pending = 0;
    for (const i of invoices) {
      if (i.status === 'paid') paid += i.amount_idr;
      if (i.status === 'pending') pending += i.amount_idr;
    }
    return { paid, pending };
  }, [invoices]);

  const handleExportCsv = () => {
    downloadCsvFile(
      `zuno-kios-invoices-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID Invoice', 'Tanggal', 'Kios', 'Email', 'Paket', 'Nominal (Rp)', 'Status', 'Metode', 'Catatan'],
      filteredInvoices.map((i) => [
        i.id,
        formatTanggalWaktuWib(i.created_at),
        i.kios_nama,
        i.owner_email,
        i.plan_name,
        i.amount_idr,
        i.status,
        i.metode_bayar,
        i.catatan,
      ]),
    );
  };

  return (
    <div className="space-y-4">
      {/* Header + Tabs */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Pembayaran &amp; Paket Langganan
            </h1>
            <p className="text-xs text-slate-500">
              Catat konfirmasi transfer WhatsApp, verifikasi tagihan pending, dan kelola harga paket SaaS.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('invoices')}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                tab === 'invoices' ? 'bg-[#0059AD] text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Riwayat Pembayaran ({invoices.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('plans')}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                tab === 'plans' ? 'bg-[#0059AD] text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Paket ({plans.length})
            </button>
          </div>
        </div>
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

      {tab === 'invoices' ? (
        <div className="space-y-4">
          {/* Summary Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Total Lunas</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-700">
                {formatRupiah(totals.paid)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-slate-500">Menunggu Verifikasi</p>
              <p className="mt-1 text-xl font-extrabold text-amber-700">
                {formatRupiah(totals.pending)}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
              <button
                type="button"
                onClick={() => setShowAddInvoice((v) => !v)}
                className="flex-1 rounded-xl bg-[#FFC107] px-3 py-2.5 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
              >
                {showAddInvoice ? 'Tutup Form' : '+ Catat Pembayaran'}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                CSV
              </button>
            </div>
          </div>

          {/* Form Catat Pembayaran Manual */}
          {showAddInvoice && (
            <div className="rounded-2xl border border-[#0059AD]/20 bg-white p-4 shadow-sm sm:p-5">
              <h2 className="text-sm font-extrabold text-slate-900">
                Catat Pembayaran / Buat Tagihan Baru
              </h2>
              <form action={invAction} className="mt-3 space-y-3">
                {invState.error && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    {invState.error}
                  </p>
                )}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Pilih Kios</label>
                    <select
                      name="kiosId"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                    >
                      <option value="">-- Pilih Kios --</option>
                      {tenants.map((t) => (
                        <option key={t.kios_id} value={t.kios_id}>
                          {t.nama} ({t.owner_email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Paket</label>
                    <select
                      name="planId"
                      defaultValue={plans.find((p) => p.code === 'pro')?.id ?? plans[0]?.id ?? ''}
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
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Durasi (Hari)</label>
                    <input
                      type="number"
                      name="durationDays"
                      min={1}
                      defaultValue={30}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Nominal (Rp)</label>
                    <input
                      type="number"
                      name="amountIdr"
                      min={0}
                      required
                      defaultValue={35000}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-extrabold text-[#0059AD] outline-none focus:border-[#0059AD]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Metode Bayar</label>
                    <input
                      type="text"
                      name="metodeBayar"
                      defaultValue="Transfer Manual / WA"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#0059AD]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Status Invoice</label>
                    <select
                      name="invoiceStatus"
                      defaultValue="paid"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                    >
                      <option value="paid">Lunas (Langsung Perpanjang)</option>
                      <option value="pending">Pending (Belum Lunas)</option>
                    </select>
                  </div>
                </div>
                <input
                  type="text"
                  name="catatan"
                  placeholder="Catatan tambahan (mis. bukti transfer BRI tgl 27 Des)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#0059AD]"
                />
                <button
                  type="submit"
                  disabled={isSavingInv}
                  className="rounded-xl bg-[#0059AD] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#004587] disabled:opacity-60"
                >
                  {isSavingInv ? 'Menyimpan...' : 'Simpan Invoice'}
                </button>
              </form>
            </div>
          )}

          {/* Status Filter Pills */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(['all', 'paid', 'pending', 'expired', 'failed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                  statusFilter === s
                    ? 'bg-[#0059AD] text-white'
                    : 'border border-slate-200 bg-white text-slate-600'
                }`}
              >
                {s === 'all' ? 'Semua' : s}
              </button>
            ))}
          </div>

          {/* Invoices List */}
          {filteredInvoices.length === 0 ? (
            <div className="rounded-2xl bg-white p-10 text-center shadow-xs">
              <p className="text-sm font-bold text-slate-700">Belum ada invoice</p>
              <p className="mt-1 text-xs text-slate-400">
                Catat pembayaran pertama menggunakan tombol + Catat Pembayaran di atas.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs">
              {filteredInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-extrabold text-slate-900">
                        {inv.kios_nama}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${INVOICE_BADGE[inv.status]}`}
                      >
                        {inv.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {inv.owner_email} · {inv.plan_name} · {inv.metode_bayar}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      Dibuat {formatTanggalWaktuWib(inv.created_at)}
                      {inv.paid_at ? ` · Lunas ${formatTanggalWaktuWib(inv.paid_at)}` : ''}
                      {inv.catatan ? ` · "${inv.catatan}"` : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                    <p className="text-base font-extrabold tabular-nums text-slate-900">
                      {formatRupiah(inv.amount_idr)}
                    </p>
                    {inv.status === 'pending' && (
                      <div className="flex gap-1.5">
                        <form action={resolveInvoiceAction}>
                          <input type="hidden" name="invoiceId" value={inv.id} />
                          <input type="hidden" name="newStatus" value="paid" />
                          <input type="hidden" name="addDays" value="30" />
                          <button
                            type="submit"
                            className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-emerald-700"
                          >
                            Konfirmasi Lunas (+30 Hr)
                          </button>
                        </form>
                        <form action={resolveInvoiceAction}>
                          <input type="hidden" name="invoiceId" value={inv.id} />
                          <input type="hidden" name="newStatus" value="failed" />
                          <button
                            type="submit"
                            className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                          >
                            Batalkan
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setEditingPlan('new')}
              className="rounded-xl bg-[#FFC107] px-4 py-2 text-xs font-extrabold text-slate-900 shadow-xs hover:brightness-95"
            >
              + Tambah Paket Baru
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs ${
                  p.is_active ? 'border-[#0059AD]/25' : 'border-slate-200 opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-slate-600">
                      {p.code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        p.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {p.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-extrabold text-slate-900">{p.name}</h3>
                  <p className="mt-1 text-2xl font-extrabold text-[#0059AD]">
                    {formatRupiah(p.monthly_price_idr)}
                    <span className="text-xs font-semibold text-slate-400">/bln</span>
                  </p>
                  <p className="mt-2 text-xs text-slate-500">{p.description || '-'}</p>
                  <ul className="mt-3 space-y-1 text-[11px] font-semibold text-slate-600">
                    <li>• Trial default: {p.trial_days} hari</li>
                    <li>• Maks. kasir: {p.max_kasir}</li>
                    <li>• Maks. produk: {p.max_produk.toLocaleString('id-ID')}</li>
                  </ul>
                </div>

                <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditingPlan(p)}
                    className="flex-1 rounded-xl bg-[#EEF4FB] py-2 text-xs font-extrabold text-[#0059AD] hover:bg-[#dce8f7]"
                  >
                    Ubah Paket
                  </button>
                  <form action={togglePlanActiveAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="name" value={p.name} />
                    <input type="hidden" name="nextActive" value={String(!p.is_active)} />
                    <button
                      type="submit"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                    >
                      {p.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>

          {editingPlan && (
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 sm:items-center sm:p-4"
              onClick={() => setEditingPlan(null)}
            >
              <div
                className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-slate-900">
                    {editingPlan === 'new' ? 'Tambah Paket Baru' : `Edit Paket: ${editingPlan.name}`}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditingPlan(null)}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-bold"
                  >
                    ×
                  </button>
                </div>

                <form action={planAction} className="mt-4 space-y-3">
                  {editingPlan !== 'new' && (
                    <input type="hidden" name="id" value={editingPlan.id} />
                  )}
                  {planState.error && (
                    <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                      {planState.error}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">Kode Paket</label>
                      <input
                        type="text"
                        name="code"
                        required
                        defaultValue={editingPlan === 'new' ? '' : editingPlan.code}
                        placeholder="mis. pro_tahunan"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono font-bold outline-none focus:border-[#0059AD]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">Harga / Bulan (Rp)</label>
                      <input
                        type="number"
                        name="monthlyPriceIdr"
                        min={0}
                        required
                        defaultValue={editingPlan === 'new' ? 35000 : editingPlan.monthly_price_idr}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-extrabold text-[#0059AD] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Nama Paket</label>
                    <input
                      type="text"
                      name="name"
                      required
                      defaultValue={editingPlan === 'new' ? '' : editingPlan.name}
                      placeholder="Zuno Kios Full Access"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block text-[10px] font-bold text-slate-600">Trial (Hr)</label>
                      <input
                        type="number"
                        name="trialDays"
                        min={0}
                        defaultValue={editingPlan === 'new' ? 14 : editingPlan.trial_days}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold text-slate-600">Maks Kasir</label>
                      <input
                        type="number"
                        name="maxKasir"
                        min={1}
                        defaultValue={editingPlan === 'new' ? 10 : editingPlan.max_kasir}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold text-slate-600">Maks Produk</label>
                      <input
                        type="number"
                        name="maxProduk"
                        min={1}
                        defaultValue={editingPlan === 'new' ? 100000 : editingPlan.max_produk}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Deskripsi</label>
                    <textarea
                      name="description"
                      rows={2}
                      defaultValue={editingPlan === 'new' ? '' : editingPlan.description}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      name="isActive"
                      defaultChecked={editingPlan === 'new' ? true : editingPlan.is_active}
                      className="h-4 w-4 rounded accent-[#0059AD]"
                    />
                    Paket Aktif
                  </label>

                  <button
                    type="submit"
                    disabled={isSavingPlan}
                    className="w-full rounded-xl bg-[#0059AD] py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
                  >
                    {isSavingPlan ? 'Menyimpan...' : 'Simpan Paket'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
