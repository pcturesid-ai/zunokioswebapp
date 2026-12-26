'use client';

import { useActionState, useMemo, useState } from 'react';
import type { Transaksi } from '@/modules/transaksi/types';
import {
  createTransaksiAction,
  deleteTransaksiAction,
  type ActionResult,
} from '@/modules/transaksi/actions';
import { LAYANAN_STANDAR, getLayananIcon } from '@/modules/layanan/constants';
import { formatRupiah, todayIso } from '@/lib/format';

interface TransaksiClientProps {
  initialData: Transaksi[];
}

const initialState: ActionResult = {};
const KAT_PENGELUARAN = ['Stok', 'Sewa', 'Listrik', 'Gaji', 'Transport', 'Lainnya'];

export function TransaksiClient({ initialData }: TransaksiClientProps) {
  const [showForm, setShowForm] = useState(false);
  const [jenisForm, setJenisForm] = useState<'penjualan' | 'pengeluaran'>('penjualan');
  const [filterJenis, setFilterJenis] = useState<'semua' | 'penjualan' | 'pengeluaran'>('semua');
  const [query, setQuery] = useState('');

  const [state, formAction, isPending] = useActionState(createTransaksiAction, initialState);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialData.filter((t) => {
      if (filterJenis !== 'semua' && t.jenis !== filterJenis) return false;
      if (!q) return true;
      return (
        t.kategori.toLowerCase().includes(q) ||
        t.ket.toLowerCase().includes(q) ||
        (t.nomor ?? '').toLowerCase().includes(q)
      );
    });
  }, [initialData, filterJenis, query]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Transaksi</h1>
          <p className="text-sm text-slate-500">
            Catat penjualan harian dan pengeluaran operasional konter.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="rounded-xl bg-brand-blue px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-blue-dark"
        >
          {showForm ? 'Tutup Form' : '+ Tambah Transaksi'}
        </button>
      </div>

      {/* Form Tambah Transaksi */}
      {showForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-slate-900">Catat Transaksi Baru</h2>
          <form action={formAction} className="space-y-4">
            {state.error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {state.error}
              </div>
            )}
            {state.success && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
              >
                {state.success}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tanggal
                </label>
                <input
                  type="date"
                  name="tgl"
                  defaultValue={todayIso()}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Jenis
                </label>
                <select
                  name="jenis"
                  value={jenisForm}
                  onChange={(e) =>
                    setJenisForm(e.target.value as 'penjualan' | 'pengeluaran')
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="penjualan">Penjualan</option>
                  <option value="pengeluaran">Pengeluaran</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kategori / Layanan
                </label>
                <select
                  name="kategori"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {(jenisForm === 'penjualan'
                    ? LAYANAN_STANDAR.map((l) => l.nama)
                    : KAT_PENGELUARAN
                  ).map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {jenisForm === 'penjualan' ? 'Harga Jual (Rp)' : 'Nominal (Rp)'}
                </label>
                <input
                  type="number"
                  name="harga"
                  min={1}
                  required
                  placeholder="25000"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {jenisForm === 'penjualan' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Modal (Rp)
                  </label>
                  <input
                    type="number"
                    name="modal"
                    min={0}
                    defaultValue={0}
                    placeholder="23000"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              {jenisForm === 'penjualan' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nomor Tujuan (Opsional)
                  </label>
                  <input
                    type="text"
                    name="nomor"
                    maxLength={30}
                    placeholder="0812xxxx / ID Pelanggan"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Keterangan (Opsional)
              </label>
              <input
                type="text"
                name="ket"
                maxLength={80}
                placeholder="Catatan singkat"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-xl bg-brand-blue px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-blue-dark disabled:opacity-60"
              >
                {isPending ? 'Menyimpan...' : 'Simpan Transaksi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter & Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5">
          {(['semua', 'penjualan', 'pengeluaran'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterJenis(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                filterJenis === tab
                  ? 'bg-brand-blue text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari kategori, nomor, atau keterangan..."
          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-brand-blue sm:w-72"
        />
      </div>

      {/* Daftar Transaksi */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada data transaksi yang cocok.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Layanan / Kategori</th>
                  <th className="px-4 py-3">Nomor / Ket</th>
                  <th className="px-4 py-3 text-right">Harga</th>
                  <th className="px-4 py-3 text-right">Laba</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((t) => {
                  const icon = getLayananIcon(t.kategori);
                  const isPenjualan = t.jenis === 'penjualan';
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                        {t.tgl}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {icon && (
                            <img
                              src={icon}
                              alt=""
                              className="h-6 w-6 rounded object-contain"
                            />
                          )}
                          <span className="font-semibold text-slate-800">{t.kategori}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {t.nomor && <span className="font-medium text-slate-800">{t.nomor}</span>}
                        {t.nomor && t.ket ? ' · ' : ''}
                        {t.ket}
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${
                          isPenjualan ? 'text-slate-900' : 'text-rose-600'
                        }`}
                      >
                        {isPenjualan ? '' : '-'}
                        {formatRupiah(t.harga)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold text-emerald-600">
                        {isPenjualan ? formatRupiah(t.harga - t.modal) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <form action={deleteTransaksiAction.bind(null, t.id)}>
                          <button
                            type="submit"
                            className="text-xs font-medium text-rose-600 hover:underline"
                          >
                            Hapus
                          </button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
