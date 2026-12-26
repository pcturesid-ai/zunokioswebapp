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
import {
  LAYANAN_STANDAR,
  getLayananIcon,
  getServiceInputConfig,
} from '@/modules/layanan/constants';
import { detectOperatorsFromPhone } from '@/modules/layanan/operatorDetect';
import type { OperatorItem } from '@/modules/layanan/queries';
import { formatRupiah, todayIso } from '@/lib/format';

interface TransaksiClientProps {
  initialData: Transaksi[];
  produkList: Produk[];
  operators?: OperatorItem[];
  initialKategori?: string;
  initialTab?: 'input' | 'riwayat';
}

const initialState: ActionResult = {};
const KAT_PENGELUARAN = ['Stok', 'Sewa', 'Listrik', 'Gaji', 'Transport', 'Lainnya'];

function formatDateHeading(isoDate: string, today: string): string {
  if (isoDate === today) return 'Hari Ini';
  const dToday = new Date(today + 'T00:00:00');
  const dItem = new Date(isoDate + 'T00:00:00');
  const diffDays = Math.round((dToday.getTime() - dItem.getTime()) / 86400000);
  if (diffDays === 1) return 'Kemarin';
  return dItem.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function TransaksiClient({
  initialData,
  produkList,
  operators = [],
  initialKategori,
  initialTab = 'riwayat',
}: TransaksiClientProps) {
  const isLockedKategori = Boolean(initialKategori);
  const [viewTab, setViewTab] = useState<'input' | 'riwayat'>(initialTab);
  const [jenisForm, setJenisForm] = useState<'penjualan' | 'pengeluaran'>('penjualan');
  const [kategori, setKategori] = useState(initialKategori || 'Pulsa Reguler');
  const [nomor, setNomor] = useState('');
  const [activeGroup, setActiveGroup] = useState<string>('');
  const [productSearch, setProductSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'termurah' | 'termahal'>('termurah');
  const [selectedProdukId, setSelectedProdukId] = useState<number | null>(null);
  const [harga, setHarga] = useState('');
  const [modal, setModal] = useState('');
  const [ket, setKet] = useState('');

  const [filterJenis, setFilterJenis] = useState<'semua' | 'penjualan' | 'pengeluaran'>('semua');
  const [historyQuery, setHistoryQuery] = useState('');

  const [state, formAction, isPending] = useActionState(createTransaksiAction, initialState);

  const today = todayIso();
  const serviceConfig = useMemo(() => getServiceInputConfig(kategori), [kategori]);

  const detectedOperators = useMemo(() => {
    if (jenisForm !== 'penjualan' || !serviceConfig.detectOperator) return [];
    return detectOperatorsFromPhone(nomor, operators);
  }, [jenisForm, serviceConfig.detectOperator, nomor, operators]);

  const detectedOperator = detectedOperators.length > 0 ? detectedOperators.join(' / ') : null;

  const activeIcon =
    jenisForm === 'penjualan' ? getLayananIcon(kategori) : '/assets/icons/finance.png';

  const productGroups = useMemo(() => {
    if (jenisForm !== 'penjualan') return [];
    const byKategori = produkList.filter((p) => p.aktif && p.kategori === kategori);
    const byOperator =
      detectedOperators.length > 0
        ? byKategori.filter((p) =>
            detectedOperators.some(
              (op) =>
                (p.operator ?? '').toLowerCase() === op.toLowerCase() ||
                p.nama.toLowerCase().includes(op.toLowerCase()),
            ),
          )
        : byKategori;

    const list = byOperator.length > 0 ? byOperator : byKategori;
    return Array.from(new Set(list.map((p) => p.nama)));
  }, [produkList, jenisForm, kategori, detectedOperators]);

  const effectiveGroup = useMemo(() => {
    if (productGroups.length === 0) return '';
    if (activeGroup && productGroups.includes(activeGroup)) return activeGroup;
    return productGroups[0];
  }, [productGroups, activeGroup]);

  const visibleVariants = useMemo(() => {
    if (jenisForm !== 'penjualan' || !effectiveGroup) return [];
    const q = productSearch.trim().toLowerCase();
    const list = produkList.filter(
      (p) =>
        p.aktif &&
        p.kategori === kategori &&
        p.nama === effectiveGroup &&
        (!q ||
          (p.varian ?? '').toLowerCase().includes(q) ||
          p.nama.toLowerCase().includes(q)),
    );
    return [...list].sort((a, b) =>
      sortOrder === 'termurah' ? a.harga_jual - b.harga_jual : b.harga_jual - a.harga_jual,
    );
  }, [produkList, jenisForm, kategori, effectiveGroup, productSearch, sortOrder]);

  const selectedProduk = useMemo(
    () => produkList.find((p) => p.id === selectedProdukId) ?? null,
    [produkList, selectedProdukId],
  );

  const groupedHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    const filtered = initialData.filter((t) => {
      if (filterJenis !== 'semua' && t.jenis !== filterJenis) return false;
      if (!q) return true;
      return (
        t.kategori.toLowerCase().includes(q) ||
        t.ket.toLowerCase().includes(q) ||
        (t.nomor ?? '').toLowerCase().includes(q)
      );
    });

    const groups = new Map<string, Transaksi[]>();
    for (const item of filtered) {
      const existing = groups.get(item.tgl);
      if (existing) {
        existing.push(item);
      } else {
        groups.set(item.tgl, [item]);
      }
    }
    return Array.from(groups.entries()).map(([tgl, items]) => ({
      tgl,
      heading: formatDateHeading(tgl, today),
      items,
    }));
  }, [initialData, filterJenis, historyQuery, today]);

  const handleSelectVarian = (p: Produk) => {
    setSelectedProdukId(p.id);
    setHarga(String(p.harga_jual));
    setModal(String(p.modal));
    setKet(p.varian ? `${p.nama} ${p.varian}` : p.nama);
  };

  if (viewTab === 'riwayat') {
    return (
      <div className="pb-24">
        {/* Top Blue Header (gaya Referensi Riwayat Transaksi) */}
        <div className="bg-gradient-to-br from-[#0059AD] to-[#004182] px-4 pb-6 pt-5 text-white md:rounded-3xl md:px-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">Transaksi</h1>
              <p className="mt-0.5 text-xs text-blue-100">
                Riwayat semua transaksi Anda
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewTab('input')}
              className="rounded-xl bg-[#FFC107] px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95"
            >
              + Catat
            </button>
          </div>

          {/* Filter Pills inside Header */}
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {(
              [
                { key: 'semua', label: 'SEMUA' },
                { key: 'penjualan', label: 'PENJUALAN' },
                { key: 'pengeluaran', label: 'PENGELUARAN' },
              ] as const
            ).map((tab) => {
              const active = filterJenis === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterJenis(tab.key)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold tracking-wide transition ${
                    active
                      ? 'bg-white text-[#0059AD] shadow-xs'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Date-Grouped List */}
        <div className="mx-4 mt-4 space-y-5 md:mx-0">
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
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
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              placeholder="Cari transaksi"
              className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
          </div>

          {groupedHistory.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center shadow-xs">
              <p className="text-sm font-bold text-slate-700">Belum ada transaksi</p>
              <p className="mt-1 text-xs text-slate-400">
                Ketuk tombol + Catat di atas untuk mencatat transaksi pertamamu.
              </p>
            </div>
          ) : (
            groupedHistory.map((group) => (
              <div key={group.tgl} className="space-y-2.5">
                <h2 className="px-1 text-sm font-bold text-slate-800">{group.heading}</h2>

                <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-xs">
                  {group.items.map((t) => {
                    const isPenjualan = t.jenis === 'penjualan';
                    return (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-3 px-4 py-3.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                              isPenjualan
                                ? 'bg-emerald-50 text-emerald-600'
                                : 'bg-rose-50 text-rose-600'
                            }`}
                          >
                            {isPenjualan ? (
                              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                <circle cx="12" cy="12" r="9" />
                                <path d="m9 12 2 2 4-4" />
                              </svg>
                            ) : (
                              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                <circle cx="12" cy="12" r="9" />
                                <path d="M8 12h8" />
                              </svg>
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold text-slate-900">
                              {t.ket || t.kategori}
                            </p>
                            <p className="truncate text-xs text-slate-500">{t.kategori}</p>
                            <p className="mt-0.5 truncate text-[11px] text-slate-400">
                              {t.nomor ? `${t.nomor} • ` : ''}#{t.id}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-sm font-extrabold text-slate-900">
                            {isPenjualan ? '' : '-'}
                            {t.harga.toLocaleString('id-ID')}
                          </p>
                          <div className="mt-1 flex items-center justify-end gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                isPenjualan
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  isPenjualan ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                              {isPenjualan ? 'LUNAS' : 'KELUAR'}
                            </span>
                            <form action={deleteTransaksiAction.bind(null, t.id)}>
                              <button
                                type="submit"
                                className="text-[11px] font-semibold text-slate-400 hover:text-rose-600"
                                title="Hapus transaksi"
                              >
                                ×
                              </button>
                            </form>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24">
      {/* Top Blue Header (Mode Input Transaksi) */}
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

          <button
            type="button"
            onClick={() => setViewTab('riwayat')}
            className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            Lihat Riwayat ({initialData.length})
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-sm">
            {activeIcon ? (
              <img src={activeIcon} alt="" className="h-8 w-8 object-contain" />
            ) : (
              <span className="text-sm font-bold text-[#0059AD]">ZK</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-lg font-extrabold leading-tight">{kategori}</h1>
              {detectedOperator && (
                <span className="rounded-full bg-[#FFC107] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-900">
                  {detectedOperator}
                </span>
              )}
            </div>
            <p className="text-xs text-blue-100">
              {jenisForm === 'penjualan'
                ? 'Catat transaksi tanpa ribet!'
                : 'Catat biaya stok & operasional konter'}
            </p>
          </div>
        </div>
      </div>

      {/* Floating Card: Nomor HP & Pilihan Varian */}
      <div className="mx-4 -mt-11 space-y-4 md:mx-0">
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="jenis" value={jenisForm} />
          <input type="hidden" name="tgl" value={today} />

          <div className="rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70">
            {state.error && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {state.error}
              </div>
            )}
            {state.success && (
              <div
                role="status"
                className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
              >
                {state.success}
              </div>
            )}

            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                {jenisForm === 'penjualan' ? serviceConfig.label : 'Kategori Pengeluaran'}
              </span>
              {!isLockedKategori && (
                <div className="flex gap-2 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setJenisForm('penjualan');
                      setKategori('Pulsa Reguler');
                      setSelectedProdukId(null);
                      setHarga('');
                      setModal('');
                      setKet('');
                    }}
                    className={jenisForm === 'penjualan' ? 'text-[#0059AD] underline' : 'text-slate-400'}
                  >
                    Penjualan
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => {
                      setJenisForm('pengeluaran');
                      setKategori('Stok');
                      setSelectedProdukId(null);
                      setHarga('');
                      setModal('');
                      setKet('');
                    }}
                    className={jenisForm === 'pengeluaran' ? 'text-[#0059AD] underline' : 'text-slate-400'}
                  >
                    Pengeluaran
                  </button>
                </div>
              )}
            </div>

            {jenisForm === 'penjualan' && (
              <div className="mb-3 flex items-center gap-2.5 rounded-2xl border-2 border-[#0059AD] bg-white px-3.5 py-2.5">
                <svg
                  className="h-5 w-5 shrink-0 text-slate-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="9" cy="6" r="1" />
                  <circle cx="15" cy="6" r="1" />
                  <circle cx="9" cy="12" r="1" />
                  <circle cx="15" cy="12" r="1" />
                  <circle cx="9" cy="18" r="1" />
                  <circle cx="15" cy="18" r="1" />
                </svg>
                <input
                  type={serviceConfig.inputType}
                  name="nomor"
                  maxLength={30}
                  value={nomor}
                  onChange={(e) => setNomor(e.target.value)}
                  placeholder={serviceConfig.placeholder}
                  className="w-full bg-transparent text-base font-bold tracking-wide text-slate-900 outline-none placeholder:text-sm placeholder:font-normal placeholder:text-slate-400"
                />
                {nomor && (
                  <button
                    type="button"
                    onClick={() => setNomor('')}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs text-slate-500 hover:bg-slate-100"
                  >
                    ×
                  </button>
                )}
              </div>
            )}

            {isLockedKategori ? (
              <input type="hidden" name="kategori" value={kategori} />
            ) : (
              <select
                name="kategori"
                value={kategori}
                onChange={(e) => {
                  setKategori(e.target.value);
                  setActiveGroup('');
                  setSelectedProdukId(null);
                }}
                className="w-full rounded-xl bg-[#EEF4FB] px-3 py-2 text-xs font-bold text-[#0059AD] outline-none"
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
            )}
          </div>

          {/* Pill Tabs Nama Produk */}
          {jenisForm === 'penjualan' && productGroups.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {productGroups.map((groupName) => {
                const isActive = effectiveGroup === groupName;
                return (
                  <button
                    key={groupName}
                    type="button"
                    onClick={() => {
                      setActiveGroup(groupName);
                      setSelectedProdukId(null);
                    }}
                    className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                      isActive
                        ? 'bg-[#0059AD] text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {groupName}
                  </button>
                );
              })}
            </div>
          )}

          {/* Search & Sort */}
          {jenisForm === 'penjualan' && productGroups.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="flex flex-1 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2">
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
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Cari produk"
                  className="w-full bg-transparent text-xs text-slate-800 outline-none placeholder:text-slate-400"
                />
              </div>

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'termurah' | 'termahal')}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 outline-none"
              >
                <option value="termurah">Termurah</option>
                <option value="termahal">Termahal</option>
              </select>
            </div>
          )}

          {/* List Kartu Varian */}
          {jenisForm === 'penjualan' && (
            <div className="space-y-2.5">
              {visibleVariants.length > 0 ? (
                visibleVariants.map((p) => {
                  const isSelected = selectedProdukId === p.id;
                  const laba = p.harga_jual - p.modal;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectVarian(p)}
                      className={`flex w-full items-center justify-between rounded-2xl border bg-white px-4 py-3.5 text-left shadow-xs transition ${
                        isSelected
                          ? 'border-[#0059AD] ring-2 ring-[#0059AD]/20'
                          : 'border-slate-200/80 hover:border-[#0059AD]/50'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">
                          {p.varian ? `${p.nama} ${p.varian}` : p.nama}
                        </p>
                        <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <span>⚡</span>
                          <span>
                            Modal {formatRupiah(p.modal)} · Laba {formatRupiah(laba)}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-extrabold text-[#0059AD]">
                          {p.harga_jual.toLocaleString('id-ID')}
                        </p>
                        {isSelected && (
                          <span className="mt-0.5 inline-block text-[10px] font-bold text-[#0059AD]">
                            ✓ Dipilih
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="rounded-2xl bg-white p-6 text-center shadow-xs">
                  <p className="text-xs font-semibold text-slate-700">
                    Belum ada produk untuk {kategori}
                    {detectedOperator ? ` (${detectedOperator})` : ''}.
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Tambahkan produk di{' '}
                    <Link href="/dashboard/produk" className="font-semibold text-[#0059AD] underline">
                      Katalog Produk
                    </Link>{' '}
                    terlebih dahulu.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Konfirmasi Penjualan (dari Produk terpilih) */}
          {jenisForm === 'penjualan' && selectedProduk && (
            <div className="rounded-2xl border border-[#0059AD]/20 bg-white p-4 shadow-sm">
              <input type="hidden" name="harga" value={harga} />
              <input type="hidden" name="modal" value={modal} />
              <input type="hidden" name="ket" value={ket} />

              <button
                type="submit"
                disabled={isPending}
                className="flex w-full items-center justify-between rounded-2xl bg-[#0059AD] px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="flex items-center gap-2">
                  {isPending && (
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
                      <path className="opacity-90" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3Z" />
                    </svg>
                  )}
                  {isPending
                    ? 'Menyimpan...'
                    : `Catat: ${selectedProduk.nama} ${selectedProduk.varian ?? ''}`}
                </span>
                <span className="rounded-xl bg-[#FFC107] px-3 py-1 text-xs font-extrabold text-slate-900">
                  {formatRupiah(selectedProduk.harga_jual)}
                </span>
              </button>
            </div>
          )}

          {/* Input Manual Khusus Pengeluaran */}
          {jenisForm === 'pengeluaran' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Nominal Pengeluaran (Rp)
                  </label>
                  <input
                    type="number"
                    name="harga"
                    min={1}
                    required
                    value={harga}
                    onChange={(e) => setHarga(e.target.value)}
                    placeholder="50000"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-extrabold text-slate-900 outline-none focus:border-[#0059AD]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Keterangan
                  </label>
                  <input
                    type="text"
                    name="ket"
                    maxLength={80}
                    value={ket}
                    onChange={(e) => setKet(e.target.value)}
                    placeholder="Catatan pengeluaran"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0059AD]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending || !harga}
                className="flex w-full items-center justify-between rounded-2xl bg-[#0059AD] px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="flex items-center gap-2">
                  {isPending && (
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
                      <path className="opacity-90" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3Z" />
                    </svg>
                  )}
                  {isPending ? 'Menyimpan...' : 'Simpan Pengeluaran'}
                </span>
                <span className="rounded-xl bg-[#FFC107] px-3 py-1 text-xs font-extrabold text-slate-900">
                  {harga ? formatRupiah(Number(harga)) : 'Isi Nominal'}
                </span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
