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
        (p.varian ?? '').toLowerCase().includes(q) ||
        p.kategori.toLowerCase().includes(q) ||
        (p.operator ?? '').toLowerCase().includes(q) ||
        (p.kode_produk ?? '').toLowerCase().includes(q),
    );
  }, [initialData, query]);

  // Kelompokkan varian di bawah Kategori + Nama Produk
  const grouped = useMemo(() => {
    const map = new Map<
      string,
      { kategori: string; nama: string; operator: string | null; items: Produk[] }
    >();
    for (const p of filtered) {
      const key = `${p.kategori}__${p.nama}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(p);
      } else {
        map.set(key, {
          kategori: p.kategori,
          nama: p.nama,
          operator: p.operator,
          items: [p],
        });
      }
    }
    return Array.from(map.values());
  }, [filtered]);

  return (
    <div className="space-y-5 p-4 md:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            Katalog Produk &amp; Varian
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Susun berdasarkan Kategori → Nama Produk → Varian (mis. Pulsa Telkomsel: 10.000, 15.000).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="rounded-xl bg-[#0059AD] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#004587]"
        >
          {showForm ? 'Tutup Form' : '+ Tambah Produk / Varian'}
        </button>
      </div>

      {showForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-sm font-bold text-slate-900">
            Tambah Produk &amp; Varian Baru
          </h2>
          <form action={formAction} className="space-y-4">
            {state.error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {state.error}
              </div>
            )}
            {state.success && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
              >
                {state.success}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kategori (Layanan)
                </label>
                <select
                  name="kategori"
                  required
                  className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-sm"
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
                  Nama Produk
                </label>
                <input
                  type="text"
                  name="nama"
                  required
                  placeholder="Contoh: Pulsa Telkomsel"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Varian
                </label>
                <input
                  type="text"
                  name="varian"
                  required
                  placeholder="Contoh: 10.000 / 15.000"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Operator
                </label>
                <input
                  type="text"
                  name="operator"
                  placeholder="Telkomsel / XL / PLN"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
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
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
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
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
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
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-xl bg-[#0059AD] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#004587] disabled:opacity-60"
              >
                {isPending ? 'Menyimpan...' : 'Simpan Produk'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs font-semibold text-slate-500">
          {grouped.length} grup produk · {filtered.length} total varian
        </p>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama produk, varian, operator, atau kode..."
          className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs outline-none focus:border-[#0059AD] sm:w-72"
        />
      </div>

      {/* Grouped Product & Variant Cards */}
      {grouped.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-xs">
          Belum ada produk tersimpan. Klik <strong>+ Tambah Produk / Varian</strong> untuk mulai.
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => {
            const icon = getLayananIcon(group.kategori);
            return (
              <div
                key={`${group.kategori}-${group.nama}`}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {icon && (
                      <img
                        src={icon}
                        alt=""
                        className="h-7 w-7 rounded-lg bg-white p-1 object-contain ring-1 ring-slate-200/70"
                      />
                    )}
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{group.nama}</h3>
                      <p className="text-[11px] font-medium text-slate-500">
                        {group.kategori}
                        {group.operator ? ` · ${group.operator}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#EEF4FB] px-2.5 py-0.5 text-[11px] font-bold text-[#0059AD]">
                    {group.items.length} varian
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {group.items.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/60"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800">
                          {p.varian ? `Varian ${p.varian}` : p.nama}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Modal: {formatRupiah(p.modal)} · Laba:{' '}
                          <span className="font-semibold text-emerald-600">
                            {formatRupiah(p.harga_jual - p.modal)}
                          </span>
                          {p.kode_produk ? ` · ${p.kode_produk}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-extrabold text-[#0059AD]">
                          {formatRupiah(p.harga_jual)}
                        </span>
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
                        <form action={deleteProdukAction.bind(null, p.id)}>
                          <button
                            type="submit"
                            className="text-xs font-semibold text-rose-500 hover:underline"
                          >
                            Hapus
                          </button>
                        </form>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
