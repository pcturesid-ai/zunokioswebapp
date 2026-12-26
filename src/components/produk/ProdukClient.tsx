'use client';

import { useActionState, useMemo, useState } from 'react';
import type { Produk } from '@/modules/produk/types';
import {
  createProdukAction,
  deleteProdukAction,
  toggleProdukAktifAction,
} from '@/modules/produk/actions';
import type { ActionResult } from '@/modules/transaksi/actions';
import { LAYANAN_STANDAR, getLayananIcon } from '@/modules/layanan/constants';
import { formatRupiah } from '@/lib/format';

interface ProdukClientProps {
  initialData: Produk[];
}

const initialState: ActionResult = {};

export function ProdukClient({ initialData }: ProdukClientProps) {
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [state, formAction, isPending] = useActionState(createProdukAction, initialState);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return initialData;
    return initialData.filter(
      (p) =>
        p.nama.toLowerCase().includes(q) ||
        p.kategori.toLowerCase().includes(q) ||
        (p.operator ?? '').toLowerCase().includes(q) ||
        (p.kode_produk ?? '').toLowerCase().includes(q),
    );
  }, [initialData, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Katalog Produk</h1>
          <p className="text-sm text-slate-500">
            Atur daftar produk, harga jual, modal, dan kode vendor.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="rounded-xl bg-brand-blue px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-blue-dark"
        >
          {showForm ? 'Tutup Form' : '+ Tambah Produk'}
        </button>
      </div>

      {showForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-slate-900">Tambah Produk Baru</h2>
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
                  Nama Produk / Varian
                </label>
                <input
                  type="text"
                  name="nama"
                  required
                  placeholder="Contoh: Telkomsel 10.000"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kategori Layanan
                </label>
                <select
                  name="kategori"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {LAYANAN_STANDAR.map((l) => (
                    <option key={l.nama} value={l.nama}>
                      {l.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Operator (Opsional)
                </label>
                <input
                  type="text"
                  name="operator"
                  placeholder="Telkomsel / XL / PLN"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Harga Jual (Rp)
                </label>
                <input
                  type="number"
                  name="harga_jual"
                  min={1}
                  required
                  placeholder="12000"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Modal (Rp)
                </label>
                <input
                  type="number"
                  name="modal"
                  min={0}
                  defaultValue={0}
                  placeholder="10500"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kode Produk
                </label>
                <input
                  type="text"
                  name="kode_produk"
                  placeholder="TSEL10"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kode Vendor
                </label>
                <input
                  type="text"
                  name="kode_vendor"
                  placeholder="S10"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-xl bg-brand-blue px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-blue-dark disabled:opacity-60"
              >
                {isPending ? 'Menyimpan...' : 'Simpan Produk'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <p className="text-xs font-semibold text-slate-500">
          Total: {filtered.length} produk
        </p>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama produk, operator, atau kode..."
          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-brand-blue sm:w-72"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada produk tersimpan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3">Kategori / Operator</th>
                  <th className="px-4 py-3 text-right">Modal</th>
                  <th className="px-4 py-3 text-right">Harga Jual</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const icon = getLayananIcon(p.kategori);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {icon && (
                            <img
                              src={icon}
                              alt=""
                              className="h-6 w-6 rounded object-contain"
                            />
                          )}
                          <div>
                            <p className="font-semibold text-slate-800">{p.nama}</p>
                            {p.kode_produk && (
                              <p className="text-[11px] text-slate-400">
                                Kode: {p.kode_produk}
                                {p.kode_vendor ? ` · Vendor: ${p.kode_vendor}` : ''}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {p.kategori}
                        {p.operator ? ` · ${p.operator}` : ''}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs text-slate-500">
                        {formatRupiah(p.modal)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900">
                        {formatRupiah(p.harga_jual)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <form action={toggleProdukAktifAction.bind(null, p.id, p.aktif)}>
                          <button
                            type="submit"
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              p.aktif
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {p.aktif ? 'Aktif' : 'Nonaktif'}
                          </button>
                        </form>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <form action={deleteProdukAction.bind(null, p.id)}>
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
