'use client';

import { useActionState, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Transaksi } from '@/modules/transaksi/types';
import type { Produk } from '@/modules/produk/types';
import {
  createTransaksiAction,
  deleteTransaksiAction,
  type ActionResult,
} from '@/modules/transaksi/actions';
import { LAYANAN_STANDAR, getLayananIcon } from '@/modules/layanan/constants';
import { formatRupiah, todayIso } from '@/lib/format';

interface TransaksiClientProps {
  initialData: Transaksi[];
  produkList: Produk[];
  initialKategori?: string;
}

const initialState: ActionResult = {};
const KAT_PENGELUARAN = ['Stok', 'Sewa', 'Listrik', 'Gaji', 'Transport', 'Lainnya'];

export function TransaksiClient({
  initialData,
  produkList,
  initialKategori,
}: TransaksiClientProps) {
  const [jenisForm, setJenisForm] = useState<'penjualan' | 'pengeluaran'>('penjualan');
  const [kategori, setKategori] = useState(initialKategori || 'Pulsa Reguler');
  const [nomor, setNomor] = useState('');
  const [harga, setHarga] = useState('');
  const [modal, setModal] = useState('');
  const [ket, setKet] = useState('');
  const [filterJenis, setFilterJenis] = useState<'semua' | 'penjualan' | 'pengeluaran'>('semua');
  const [query, setQuery] = useState('');

  const [state, formAction, isPending] = useActionState(createTransaksiAction, initialState);

  const activeIcon =
    jenisForm === 'penjualan' ? getLayananIcon(kategori) : '/assets/icons/finance.png';

  const matchingProduk = useMemo(() => {
    if (jenisForm !== 'penjualan') return [];
    return produkList.filter((p) => p.aktif && p.kategori === kategori).slice(0, 8);
  }, [produkList, jenisForm, kategori]);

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
    <div className="pb-8">
      {/* Top Blue Header (gaya Referensi 2) */}
      <div className="bg-gradient-to-br from-[#0059AD] to-[#004182] px-4 pb-16 pt-4 text-white md:rounded-3xl md:px-6 md:pt-5">
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25"
            aria-label="Kembali ke Home"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>

          <div className="flex rounded-xl bg-white/15 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setJenisForm('penjualan');
                setKategori(initialKategori || 'Pulsa Reguler');
              }}
              className={`rounded-lg px-3 py-1 transition ${
                jenisForm === 'penjualan'
                  ? 'bg-[#FFC107] text-slate-900'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              Penjualan
            </button>
            <button
              type="button"
              onClick={() => {
                setJenisForm('pengeluaran');
                setKategori('Stok');
              }}
              className={`rounded-lg px-3 py-1 transition ${
                jenisForm === 'pengeluaran'
                  ? 'bg-[#FFC107] text-slate-900'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              Pengeluaran
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-sm">
            {activeIcon ? (
              <img src={activeIcon} alt="" className="h-8 w-8 object-contain" />
            ) : (
              <span className="text-sm font-bold text-[#0059AD]">ZK</span>
            )}
          </div>
          <div>
            <h1 className="text-lg font-extrabold leading-tight">{kategori}</h1>
            <p className="text-xs text-blue-100">
              {jenisForm === 'penjualan'
                ? 'Catat penjualan konter tanpa ribet!'
                : 'Catat biaya stok & operasional konter'}
            </p>
          </div>
        </div>
      </div>

      {/* Floating Input Card */}
      <div className="mx-4 -mt-11 space-y-5 md:mx-0">
        <div className="rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70 sm:p-5">
          <form action={formAction} className="space-y-4">
            <input type="hidden" name="jenis" value={jenisForm} />

            {state.error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {state.error}
              </div>
            )}
            {state.success && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700"
              >
                {state.success}
              </div>
            )}

            {jenisForm === 'penjualan' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">
                    Nomor HP / ID Pelanggan
                  </label>
                  <Link
                    href="/dashboard/produk"
                    className="text-xs font-semibold text-[#0059AD] hover:underline"
                  >
                    Kelola Produk ›
                  </Link>
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl bg-[#F3F6FA] px-3.5 py-3 ring-1 ring-slate-200/70 focus-within:ring-2 focus-within:ring-[#0059AD]">
                  <svg
                    className="h-5 w-5 shrink-0 text-slate-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="5" y="2" width="14" height="20" rx="2" />
                    <path d="M12 18h.01" />
                  </svg>
                  <input
                    type="text"
                    name="nomor"
                    maxLength={30}
                    value={nomor}
                    onChange={(e) => setNomor(e.target.value)}
                    placeholder="Masukkan Nomor Tujuan..."
                    className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>
              </div>
            )}

            {/* Quick Produk Tap Cards jika ada */}
            {matchingProduk.length > 0 && (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Pilih Cepat dari Katalog ({kategori})
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {matchingProduk.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setHarga(String(p.harga_jual));
                        setModal(String(p.modal));
                        setKet(p.nama);
                      }}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 text-left transition hover:border-[#0059AD] hover:bg-[#EEF4FB]"
                    >
                      <p className="truncate text-xs font-bold text-slate-800">{p.nama}</p>
                      <p className="mt-0.5 text-xs font-extrabold text-[#0059AD]">
                        {formatRupiah(p.harga_jual)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Layanan / Kategori
                </label>
                <select
                  name="kategori"
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#0059AD]"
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

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Tanggal
                </label>
                <input
                  type="date"
                  name="tgl"
                  defaultValue={todayIso()}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#0059AD]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  {jenisForm === 'penjualan' ? 'Harga Jual (Rp)' : 'Nominal (Rp)'}
                </label>
                <input
                  type="number"
                  name="harga"
                  min={1}
                  required
                  value={harga}
                  onChange={(e) => setHarga(e.target.value)}
                  placeholder="25000"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-bold text-slate-900 outline-none focus:border-[#0059AD]"
                />
              </div>

              {jenisForm === 'penjualan' && (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Modal (Rp)
                  </label>
                  <input
                    type="number"
                    name="modal"
                    min={0}
                    value={modal}
                    onChange={(e) => setModal(e.target.value)}
                    placeholder="23000"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-bold text-slate-900 outline-none focus:border-[#0059AD]"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                name="ket"
                maxLength={80}
                value={ket}
                onChange={(e) => setKet(e.target.value)}
                placeholder="Keterangan singkat (opsional)"
                className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-[#0059AD]"
              />
              <button
                type="submit"
                disabled={isPending}
                className="rounded-xl bg-[#0059AD] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#004587] disabled:opacity-60"
              >
                {isPending ? 'Menyimpan...' : 'Simpan Transaksi'}
              </button>
            </div>
          </form>
        </div>

        {/* Filter & Riwayat */}
        <div className="rounded-2xl bg-white p-4 shadow-xs">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1.5">
              {(['semua', 'penjualan', 'pengeluaran'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterJenis(tab)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                    filterJenis === tab
                      ? 'bg-[#0059AD] text-white'
                      : 'bg-[#F3F6FA] text-slate-600 hover:bg-slate-200'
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
              placeholder="Cari nomor, layanan, atau catatan..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs outline-none focus:border-[#0059AD] sm:w-64"
            />
          </div>

          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              Belum ada riwayat transaksi.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((t) => {
                const icon = getLayananIcon(t.kategori);
                const isPenjualan = t.jenis === 'penjualan';
                return (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {icon ? (
                        <img
                          src={icon}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-full bg-[#EEF4FB] p-1.5 object-contain"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">
                          {t.kategori.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-800">
                          {t.kategori}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {t.nomor ? `${t.nomor} · ` : ''}
                          {t.ket ? `${t.ket} · ` : ''}
                          {t.tgl}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <p
                          className={`text-sm font-bold ${
                            isPenjualan ? 'text-slate-900' : 'text-rose-600'
                          }`}
                        >
                          {isPenjualan ? '' : '-'}
                          {formatRupiah(t.harga)}
                        </p>
                        {isPenjualan && (
                          <p className="text-[11px] font-semibold text-emerald-600">
                            Laba {formatRupiah(t.harga - t.modal)}
                          </p>
                        )}
                      </div>
                      <form action={deleteTransaksiAction.bind(null, t.id)}>
                        <button
                          type="submit"
                          className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-500 hover:bg-rose-50"
                        >
                          Hapus
                        </button>
                      </form>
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
