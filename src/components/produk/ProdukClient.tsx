'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Produk } from '@/modules/produk/types';
import {
  createProdukBatchAction,
  deleteProdukAction,
  seedProdukStandarAction,
  toggleProdukAktifAction,
  updateProdukAction,
} from '@/modules/produk/actions';
import { PRODUK_STANDAR } from '@/modules/produk/defaults';
import type { ActionResult } from '@/modules/transaksi/actions';
import {
  LAYANAN_STANDAR,
  SERIALIZED_CATEGORIES,
  getLayananIcon,
} from '@/modules/layanan/constants';
import { OPERATOR_STANDAR_SERPUL } from '@/modules/layanan/operatorDetect';
import { formatRupiah } from '@/lib/format';

interface ProdukClientProps {
  initialData: Produk[];
  customLayanan?: string[];
  customOperators?: string[];
  stokSummary?: Record<number, { ready: number; blank: number }>;
}

interface VariantDraft {
  key: number;
  varian: string;
  modal: string;
  harga_jual: string;
  kode_produk: string;
}

const initialState: ActionResult = {};

export function ProdukClient({
  initialData,
  customLayanan = [],
  customOperators = [],
  stokSummary = {},
}: ProdukClientProps) {
  const [showForm, setShowForm] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [kategoriFilter, setKategoriFilter] = useState<string>('Semua');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const [kategori, setKategori] = useState('Pulsa Reguler');
  const [operator, setOperator] = useState('Telkomsel');
  const [namaProduk, setNamaProduk] = useState('');
  const [drafts, setDrafts] = useState<VariantDraft[]>([
    { key: 1, varian: '', modal: '', harga_jual: '', kode_produk: '' },
  ]);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [state, formAction, isPending] = useActionState(
    createProdukBatchAction,
    initialState,
  );
  const [editState, editAction, isEditing] = useActionState(
    updateProdukAction,
    initialState,
  );
  const [seedState, seedAction, isSeeding] = useActionState(
    seedProdukStandarAction,
    initialState,
  );

  // Gabungkan layanan & operator standar dengan yang ditambahkan user di /dashboard/layanan
  const layananOptions = useMemo(() => {
    const merged = new Set([...LAYANAN_STANDAR.map((l) => l.nama), ...customLayanan]);
    return Array.from(merged);
  }, [customLayanan]);

  const operatorChips = useMemo(() => {
    const merged = new Set([
      ...OPERATOR_STANDAR_SERPUL.map((o) => o.nama),
      ...customOperators,
      'PLN',
      'Umum',
    ]);
    return Array.from(merged);
  }, [customOperators]);

  // Auto-tutup & reset form setelah berhasil tambah varian
  useEffect(() => {
    if (state.success) {
      setShowForm(false);
      setNamaProduk('');
      setDrafts([{ key: Date.now(), varian: '', modal: '', harga_jual: '', kode_produk: '' }]);
      setNotice(state.success);
    }
  }, [state]);

  useEffect(() => {
    if (seedState.success) {
      setNotice(seedState.success);
    }
  }, [seedState]);

  useEffect(() => {
    if (editState.success) {
      setEditingId(null);
      setNotice(editState.success);
    }
  }, [editState]);

  const kategoriTabs = useMemo(() => {
    const cats = Array.from(new Set(initialData.map((p) => p.kategori)));
    return ['Semua', ...cats];
  }, [initialData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialData.filter((p) => {
      if (kategoriFilter !== 'Semua' && p.kategori !== kategoriFilter) return false;
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        (p.varian ?? '').toLowerCase().includes(q) ||
        p.kategori.toLowerCase().includes(q) ||
        (p.operator ?? '').toLowerCase().includes(q) ||
        (p.kode_produk ?? '').toLowerCase().includes(q)
      );
    });
  }, [initialData, kategoriFilter, query]);

  const grouped = useMemo(() => {
    const map = new Map<
      string,
      { kategori: string; nama: string; operator: string | null; items: Produk[] }
    >();
    for (const p of filtered) {
      const key = `${p.kategori.toLowerCase()}__${p.nama.trim().toLowerCase()}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(p);
      } else {
        map.set(key, {
          kategori: p.kategori,
          nama: p.nama.trim(),
          operator: p.operator,
          items: [p],
        });
      }
    }
    return Array.from(map.values());
  }, [filtered]);

  const addDraftRow = () => {
    setDrafts((prev) => [
      ...prev,
      { key: Date.now(), varian: '', modal: '', harga_jual: '', kode_produk: '' },
    ]);
  };

  const removeDraftRow = (key: number) => {
    setDrafts((prev) => (prev.length > 1 ? prev.filter((r) => r.key !== key) : prev));
  };

  const updateDraft = (key: number, field: keyof VariantDraft, val: string) => {
    setDrafts((prev) => prev.map((r) => (r.key === key ? { ...r, [field]: val } : r)));
  };

  const openAddVarianForGroup = (group: {
    kategori: string;
    nama: string;
    operator: string | null;
  }) => {
    setKategori(group.kategori);
    setNamaProduk(group.nama);
    setOperator(group.operator || 'Umum');
    setDrafts([{ key: Date.now(), varian: '', modal: '', harga_jual: '', kode_produk: '' }]);
    setNotice(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const variantsJson = useMemo(
    () =>
      JSON.stringify(
        drafts.map((d) => ({
          varian: d.varian,
          modal: Number(d.modal || 0),
          harga_jual: Number(d.harga_jual || 0),
          kode_produk: d.kode_produk,
        })),
      ),
    [drafts],
  );

  return (
    <div className="pb-24">
      {/* Top Blue Header */}
      <div className="bg-gradient-to-br from-[#0059AD] via-[#004D97] to-[#003D7A] px-4 pb-14 pt-5 text-white md:rounded-3xl md:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25 active:scale-95"
              aria-label="Kembali ke Beranda"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </Link>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">Katalog Produk</h1>
              <p className="text-xs text-blue-100">
                {grouped.length} produk · {initialData.length} varian tersimpan
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/dashboard/stok-voucher"
              className="rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/25 active:scale-95"
            >
              Stok SN
            </Link>
            <button
              type="button"
              onClick={() => {
                if (!showForm) {
                  setNamaProduk('');
                  setDrafts([
                    { key: Date.now(), varian: '', modal: '', harga_jual: '', kode_produk: '' },
                  ]);
                  setNotice(null);
                }
                setShowForm((v) => !v);
              }}
              className="rounded-xl bg-[#FFC107] px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
            >
              {showForm ? 'Tutup' : '+ Produk Baru'}
            </button>
          </div>
        </div>

        {/* Category Pills */}
        {kategoriTabs.length > 1 && (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {kategoriTabs.map((cat) => {
              const active = kategoriFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setKategoriFilter(cat)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                    active
                      ? 'bg-white text-[#0059AD] shadow-xs'
                      : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="mx-4 -mt-9 space-y-4 md:mx-0">
        {notice && !showForm && (
          <div
            role="status"
            className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 shadow-xs"
          >
            <span>✓ {notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="font-bold text-emerald-700"
            >
              ×
            </button>
          </div>
        )}
        {seedState.error && !showForm && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 shadow-xs"
          >
            {seedState.error}
          </div>
        )}

        {/* Form 3-Langkah Tambah Produk & Banyak Varian */}
        {showForm && (
          <div className="rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70 sm:p-5">
            <h2 className="text-sm font-extrabold text-slate-900">
              Tambah Produk &amp; Varian
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Isi nama produk sekali, lalu tambahkan beberapa varian sekaligus.
            </p>

            <form action={formAction} className="mt-4 space-y-4">
              <input type="hidden" name="operator" value={operator} />
              <input type="hidden" name="variantsJson" value={variantsJson} />

              {state.error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {state.error}
                </div>
              )}

              {/* Langkah 1: Kategori & Operator */}
              <div className="space-y-3 rounded-2xl bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0059AD]">
                  1. Kategori &amp; Operator
                </p>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Kategori Layanan
                  </label>
                  <select
                    name="kategori"
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-[#0059AD]"
                  >
                    {layananOptions.map((nama) => (
                      <option key={nama} value={nama}>
                        {nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Pilih Operator
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {operatorChips.map((op) => {
                      const active = operator === op;
                      return (
                        <button
                          key={op}
                          type="button"
                          onClick={() => setOperator(op)}
                          className={`rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                            active
                              ? 'bg-[#0059AD] text-white shadow-xs'
                              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {op}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Langkah 2: Nama Produk */}
              <div className="rounded-2xl bg-[#F8FAFC] p-3.5">
                <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#0059AD]">
                  2. Nama Produk
                </p>
                <input
                  type="text"
                  name="nama"
                  required
                  value={namaProduk}
                  onChange={(e) => setNamaProduk(e.target.value)}
                  placeholder={`Contoh: ${
                    kategori === 'Token Listrik'
                      ? 'Token PLN'
                      : `Pulsa ${operator === 'Umum' ? '' : operator}`.trim()
                  }`}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-[#0059AD]"
                />
              </div>

              {/* Langkah 3: Daftar Varian & Harga */}
              <div className="space-y-2.5 rounded-2xl bg-[#F8FAFC] p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0059AD]">
                    3. Daftar Varian &amp; Harga
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((v) => !v)}
                    className="text-[11px] font-semibold text-slate-500 hover:text-[#0059AD]"
                  >
                    {showAdvanced ? 'Sembunyikan Kode' : '+ Kode Produk'}
                  </button>
                </div>

                {drafts.map((row, idx) => {
                  const modalNum = Number(row.modal || 0);
                  const jualNum = Number(row.harga_jual || 0);
                  const laba = jualNum - modalNum;
                  return (
                    <div
                      key={row.key}
                      className="rounded-xl border border-slate-200 bg-white p-3"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-400">
                          Varian #{idx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          {jualNum > 0 && (
                            <span
                              className={`text-[11px] font-bold ${
                                laba >= 0 ? 'text-emerald-600' : 'text-rose-600'
                              }`}
                            >
                              Laba {formatRupiah(laba)}
                            </span>
                          )}
                          {drafts.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeDraftRow(row.key)}
                              className="text-xs font-bold text-rose-500 hover:underline"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Varian
                          </label>
                          <input
                            type="text"
                            required
                            value={row.varian}
                            onChange={(e) => updateDraft(row.key, 'varian', e.target.value)}
                            placeholder="10.000"
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Modal (Rp)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={row.modal}
                            onChange={(e) => updateDraft(row.key, 'modal', e.target.value)}
                            placeholder="10200"
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                            Harga Jual
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={row.harga_jual}
                            onChange={(e) =>
                              updateDraft(row.key, 'harga_jual', e.target.value)
                            }
                            placeholder="12000"
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-extrabold text-[#0059AD] outline-none focus:border-[#0059AD]"
                          />
                        </div>
                      </div>

                      {showAdvanced && (
                        <div className="mt-2">
                          <input
                            type="text"
                            value={row.kode_produk}
                            onChange={(e) =>
                              updateDraft(row.key, 'kode_produk', e.target.value)
                            }
                            placeholder="Kode Produk (opsional, mis. TSEL10)"
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] outline-none focus:border-[#0059AD]"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={addDraftRow}
                  className="w-full rounded-xl border border-dashed border-[#0059AD]/40 bg-white py-2 text-xs font-bold text-[#0059AD] transition hover:bg-[#EEF4FB] active:scale-[0.99]"
                >
                  + Tambah Baris Varian
                </button>
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0059AD] py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-[0.98] disabled:opacity-60"
              >
                {isPending && (
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
                    <path className="opacity-90" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3Z" />
                  </svg>
                )}
                {isPending
                  ? 'Menyimpan...'
                  : `Simpan ${drafts.length} Varian Produk`}
              </button>
            </form>
          </div>
        )}

        {/* Quick Seed Banner for Default Products */}
        {!showForm && initialData.length < PRODUK_STANDAR.length && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white px-4 py-3 shadow-xs">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900">
                Isi Produk Konter Otomatis
              </p>
              <p className="text-[11px] text-slate-500">
                Tambahkan {PRODUK_STANDAR.length} produk standar (Pulsa 7 operator, Data, Token PLN, E-Wallet). Produk yang sudah ada tidak terduplikat.
              </p>
            </div>
            <form action={seedAction} className="shrink-0">
              <button
                type="submit"
                disabled={isSeeding}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0059AD] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#004587] active:scale-95 disabled:opacity-60"
              >
                {isSeeding && (
                  <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
                    <path className="opacity-90" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3Z" />
                  </svg>
                )}
                {isSeeding ? 'Mengisi...' : '+ Isi Standar'}
              </button>
            </form>
          </div>
        )}

        {/* Search */}
        <div className="flex items-center gap-2.5 rounded-2xl bg-white px-4 py-3 shadow-xs">
          <svg
            className="h-4 w-4 shrink-0 text-slate-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama produk, varian, operator..."
            className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />
        </div>

        {/* Grouped Product Cards */}
        {grouped.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center shadow-xs">
            <p className="text-sm font-extrabold text-slate-800">
              {query || kategoriFilter !== 'Semua'
                ? 'Produk tidak ditemukan'
                : 'Belum ada produk di katalog'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {query || kategoriFilter !== 'Semua'
                ? 'Coba ubah kata kunci pencarian atau pilih tab kategori lain.'
                : 'Isi katalog otomatis dengan daftar produk konter standar atau buat manual via + Produk Baru.'}
            </p>
            {!query && kategoriFilter === 'Semua' && (
              <form action={seedAction} className="mt-4 inline-block">
                <button
                  type="submit"
                  disabled={isSeeding}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#0059AD] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-95 disabled:opacity-60"
                >
                  {isSeeding && (
                    <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
                      <path className="opacity-90" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3Z" />
                    </svg>
                  )}
                  {isSeeding
                    ? 'Mengisi Produk Standar...'
                    : `+ Isi Produk Standar (${PRODUK_STANDAR.length})`}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {grouped.map((group) => {
              const icon = getLayananIcon(group.kategori);
              return (
                <div
                  key={`${group.kategori}-${group.nama}`}
                  className="overflow-hidden rounded-2xl bg-white shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 bg-[#F8FAFC] px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {icon && (
                        <img
                          src={icon}
                          alt=""
                          className="h-8 w-8 shrink-0 rounded-full bg-[#EEF4FB] p-1.5 object-contain"
                        />
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-extrabold text-slate-900">
                          {group.nama}
                        </h3>
                        <p className="text-[11px] font-medium text-slate-500">
                          {group.kategori}
                          {group.operator ? ` · ${group.operator}` : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openAddVarianForGroup(group)}
                      className="shrink-0 rounded-xl bg-[#EEF4FB] px-3 py-1.5 text-[11px] font-extrabold text-[#0059AD] transition hover:bg-[#dce8f7] active:scale-95"
                    >
                      + Varian
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {group.items.map((p) => {
                      const isEditingRow = editingId === p.id;
                      const isConfirmDel = confirmDeleteId === p.id;
                      return (
                        <div key={p.id} className="px-4 py-3">
                          {isEditingRow ? (
                            <form action={editAction} className="space-y-2.5">
                              <input type="hidden" name="id" value={p.id} />
                              {editState.error && (
                                <p className="text-xs text-rose-600">{editState.error}</p>
                              )}
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                                    Nama Produk
                                  </label>
                                  <input
                                    type="text"
                                    name="nama"
                                    defaultValue={p.nama}
                                    required
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                                  />
                                </div>
                                <div>
                                  <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                                    Operator
                                  </label>
                                  <select
                                    name="operator"
                                    defaultValue={p.operator ?? ''}
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                                  >
                                    <option value="">(Kosong)</option>
                                    {operatorChips.map((op) => (
                                      <option key={op} value={op}>
                                        {op}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                              <div className="grid grid-cols-3 gap-2">
                                <div>
                                  <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                                    Varian
                                  </label>
                                  <input
                                    type="text"
                                    name="varian"
                                    defaultValue={p.varian ?? p.nama}
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                                  />
                                </div>
                                <div>
                                  <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                                    Modal
                                  </label>
                                  <input
                                    type="number"
                                    name="modal"
                                    min={0}
                                    defaultValue={p.modal}
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                                  />
                                </div>
                                <div>
                                  <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                                    Harga Jual
                                  </label>
                                  <input
                                    type="number"
                                    name="harga_jual"
                                    min={1}
                                    defaultValue={p.harga_jual}
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-extrabold text-[#0059AD]"
                                  />
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <input
                                  type="text"
                                  name="kode_produk"
                                  defaultValue={p.kode_produk ?? ''}
                                  placeholder="Kode produk (opsional)"
                                  className="w-40 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px]"
                                />
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingId(null)}
                                    className="rounded-lg px-3 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
                                  >
                                    Batal
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={isEditing}
                                    className="rounded-lg bg-[#0059AD] px-3 py-1 text-xs font-bold text-white"
                                  >
                                    {isEditing ? '...' : 'Simpan'}
                                  </button>
                                </div>
                              </div>
                            </form>
                          ) : (() => {
                            const st = stokSummary[p.id];
                            const hasStok = Boolean(st && (st.ready > 0 || st.blank > 0));
                            const isSerialCat = SERIALIZED_CATEGORIES.has(p.kategori);
                            return (
                              <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <p className="text-sm font-bold text-slate-900">
                                      {p.varian ? p.varian : p.nama}
                                    </p>
                                    {st && st.ready > 0 && (
                                      <Link
                                        href={`/dashboard/stok-voucher?produk=${p.id}&status=ready`}
                                        className="rounded-full bg-[#EEF4FB] px-2 py-0.5 text-[10px] font-extrabold text-[#0059AD]"
                                      >
                                        {st.ready} Siap
                                      </Link>
                                    )}
                                    {st && st.blank > 0 && (
                                      <Link
                                        href={`/dashboard/stok-voucher?produk=${p.id}&status=blank`}
                                        className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-800"
                                      >
                                        {st.blank} Blank
                                      </Link>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-400">
                                    Modal {formatRupiah(p.modal)} ·{' '}
                                    <span className="font-semibold text-emerald-600">
                                      Laba {formatRupiah(p.harga_jual - p.modal)}
                                    </span>
                                    {p.kode_produk ? ` · ${p.kode_produk}` : ''}
                                  </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                  <span className="text-sm font-extrabold tabular-nums text-[#0059AD]">
                                    {formatRupiah(p.harga_jual)}
                                  </span>
                                  {(isSerialCat || hasStok) && (
                                    <Link
                                      href={`/dashboard/stok-voucher?produk=${p.id}`}
                                      className="rounded-full bg-[#EEF4FB] px-2 py-0.5 text-[10px] font-extrabold text-[#0059AD] hover:bg-[#dce8f7]"
                                    >
                                      + SN
                                    </Link>
                                  )}
                                  <form action={toggleProdukAktifAction.bind(null, p.id, p.aktif)}>
                                    <button
                                      type="submit"
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                        p.aktif
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : 'bg-slate-100 text-slate-500'
                                      }`}
                                    >
                                      {p.aktif ? 'Aktif' : 'Off'}
                                    </button>
                                  </form>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingId(p.id);
                                      setConfirmDeleteId(null);
                                    }}
                                    className="text-xs font-semibold text-slate-500 hover:text-[#0059AD]"
                                  >
                                    Edit
                                  </button>
                                  {!isConfirmDel ? (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(p.id)}
                                      className="text-xs font-semibold text-rose-500 hover:underline"
                                    >
                                      Hapus
                                    </button>
                                  ) : (
                                    <form
                                      action={async () => {
                                        await deleteProdukAction(p.id);
                                        setConfirmDeleteId(null);
                                      }}
                                      className="flex items-center gap-1"
                                    >
                                      <button
                                        type="submit"
                                        className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white"
                                      >
                                        Ya
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="text-[10px] font-semibold text-slate-500"
                                      >
                                        Batal
                                      </button>
                                    </form>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
