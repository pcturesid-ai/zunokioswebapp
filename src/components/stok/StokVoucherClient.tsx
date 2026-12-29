'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Produk } from '@/modules/produk/types';
import {
  addStokBatchAction,
  deleteStokUnitAction,
  injectBlankVoucherAction,
  type StokActionResult,
} from '@/modules/stok/actions';
import { generateSerialRange, parseBulkSerialCodes } from '@/modules/stok/serialRange';
import {
  JENIS_KODE_LABEL,
  STATUS_STOK_LABEL,
  type JenisKodeStok,
  type StatusStokUnit,
  type StokUnit,
} from '@/modules/stok/types';
import { SERIALIZED_CATEGORIES } from '@/modules/layanan/constants';
import { formatRupiah, formatTanggalWaktuWib, todayIso } from '@/lib/format';
import { BarcodeScannerModal } from '@/components/ui/BarcodeScannerModal';

interface StokVoucherClientProps {
  initialStok: StokUnit[];
  produkList: Produk[];
  initialProdukId?: number | null;
  initialStatus?: string;
}

const initialActionState: StokActionResult = {};

type FilterTab = 'ready' | 'blank' | 'sold' | 'all';
type ScannerTarget = 'list' | 'search' | 'rangeStart' | 'rangeEnd' | null;

function defaultJenisForProduk(p?: Produk | null): JenisKodeStok {
  if (!p) return 'sn_voucher';
  const kat = p.kategori.toLowerCase();
  const nm = p.nama.toLowerCase();
  if (kat.includes('perdana') || nm.includes('perdana')) return 'kartu_perdana';
  if (kat.includes('hp') || kat.includes('gadget') || nm.includes('imei') || nm.includes('hp ')) {
    return 'imei';
  }
  return 'sn_voucher';
}

function normalizeFilterTab(raw?: string): FilterTab {
  if (raw === 'blank' || raw === 'sold' || raw === 'all' || raw === 'ready') {
    return raw;
  }
  return 'ready';
}

export function StokVoucherClient({
  initialStok,
  produkList,
  initialProdukId = null,
  initialStatus,
}: StokVoucherClientProps) {
  // Urutkan produk kategori fisik (Voucher/Perdana) di atas agar mudah dipilih
  const sortedProduk = useMemo(() => {
    return [...produkList].sort((a, b) => {
      const aSerial = SERIALIZED_CATEGORIES.has(a.kategori) ? 0 : 1;
      const bSerial = SERIALIZED_CATEGORIES.has(b.kategori) ? 0 : 1;
      if (aSerial !== bSerial) return aSerial - bSerial;
      const katCmp = a.kategori.localeCompare(b.kategori);
      if (katCmp !== 0) return katCmp;
      const nameCmp = a.nama.localeCompare(b.nama);
      if (nameCmp !== 0) return nameCmp;
      return a.harga_jual - b.harga_jual;
    });
  }, [produkList]);

  const initialSelectedProduk = useMemo(() => {
    if (initialProdukId) {
      const found = sortedProduk.find((p) => p.id === initialProdukId);
      if (found) return found;
    }
    return sortedProduk[0] ?? null;
  }, [initialProdukId, sortedProduk]);

  const [filterTab, setFilterTab] = useState<FilterTab>(() =>
    normalizeFilterTab(initialStatus),
  );
  const [produkFilter, setProdukFilter] = useState<string>(
    initialProdukId ? String(initialProdukId) : 'all',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(Boolean(initialProdukId));
  const [inputMode, setInputMode] = useState<'list' | 'range'>('list');

  // Form tambah stok
  const [selectedProdukId, setSelectedProdukId] = useState<string>(
    initialSelectedProduk ? String(initialSelectedProduk.id) : '',
  );
  const [jenisKode, setJenisKode] = useState<JenisKodeStok>(() =>
    defaultJenisForProduk(initialSelectedProduk),
  );
  const [statusAwal, setStatusAwal] = useState<'ready' | 'blank'>('ready');
  const [modalUnit, setModalUnit] = useState<string>(
    initialSelectedProduk ? String(initialSelectedProduk.modal) : '',
  );
  const [hargaJualUnit, setHargaJualUnit] = useState('');
  const [catatan, setCatatan] = useState('');
  const [codesRaw, setCodesRaw] = useState('');
  const [snAwal, setSnAwal] = useState('');
  const [snAkhir, setSnAkhir] = useState('');
  const [catatPengeluaran, setCatatPengeluaran] = useState(false);
  const [tglBelanja, setTglBelanja] = useState(() => todayIso());

  // Bulk inject state
  const [selectedBlankIds, setSelectedBlankIds] = useState<number[]>([]);
  const [showInjectModal, setShowInjectModal] = useState(false);
  const [injectTargetProdukId, setInjectTargetProdukId] = useState('');
  const [injectModeBiaya, setInjectModeBiaya] = useState<'tambah' | 'override'>('tambah');
  const [injectNilaiBiaya, setInjectNilaiBiaya] = useState('');
  const [injectCatatKeluar, setInjectCatatKeluar] = useState(false);

  // UI feedback & scanner
  const [scannerTarget, setScannerTarget] = useState<ScannerTarget>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [addState, addFormAction, isAdding] = useActionState(
    addStokBatchAction,
    initialActionState,
  );
  const [injectState, injectFormAction, isInjecting] = useActionState(
    injectBlankVoucherAction,
    initialActionState,
  );

  // Sinkronkan modal default saat memilih produk baru
  const handleSelectProdukChange = (pid: string) => {
    setSelectedProdukId(pid);
    const prod = sortedProduk.find((p) => String(p.id) === pid);
    if (prod) {
      setModalUnit(String(prod.modal));
      setJenisKode(defaultJenisForProduk(prod));
    }
  };

  useEffect(() => {
    if (addState.success) {
      setNotice(addState.success);
      setCodesRaw('');
      setSnAwal('');
      setSnAkhir('');
      setCatatan('');
      setHargaJualUnit('');
      setShowAddForm(false);
      setFilterTab(statusAwal);
    }
  }, [addState, statusAwal]);

  useEffect(() => {
    if (injectState.success) {
      setNotice(injectState.success);
      setShowInjectModal(false);
      setSelectedBlankIds([]);
      setInjectNilaiBiaya('');
      setInjectTargetProdukId('');
      setFilterTab('ready');
    }
  }, [injectState]);

  const counts = useMemo(() => {
    let ready = 0;
    let blank = 0;
    let sold = 0;
    let nilaiModalReady = 0;
    for (const s of initialStok) {
      if (s.status === 'ready') {
        ready += 1;
        nilaiModalReady += s.modal_unit;
      } else if (s.status === 'blank') {
        blank += 1;
      } else {
        sold += 1;
      }
    }
    return { ready, blank, sold, all: initialStok.length, nilaiModalReady };
  }, [initialStok]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialStok.filter((item) => {
      if (filterTab !== 'all' && item.status !== filterTab) return false;
      if (produkFilter !== 'all' && String(item.produk_id) !== produkFilter) return false;
      if (!q) return true;
      const pName = `${item.produk?.nama ?? ''} ${item.produk?.varian ?? ''} ${item.produk?.operator ?? ''}`.toLowerCase();
      return (
        item.kode_sn.toLowerCase().includes(q) ||
        pName.includes(q) ||
        item.catatan.toLowerCase().includes(q) ||
        (item.transaksi_id ? `#${item.transaksi_id}`.includes(q) : false)
      );
    });
  }, [initialStok, filterTab, produkFilter, searchQuery]);

  const listParsedCodes = useMemo(() => parseBulkSerialCodes(codesRaw, 500), [codesRaw]);

  const rangePreview = useMemo(() => {
    if (inputMode !== 'range' || !snAwal.trim() || !snAkhir.trim()) return null;
    return generateSerialRange(snAwal, snAkhir, 500);
  }, [inputMode, snAwal, snAkhir]);

  const totalPreviewCount =
    inputMode === 'range'
      ? rangePreview?.codes?.length ?? 0
      : listParsedCodes.length;
  const totalPreviewModal = totalPreviewCount * Math.max(0, Number(modalUnit) || 0);

  const visibleBlankIds = useMemo(
    () => filteredList.filter((i) => i.status === 'blank').map((i) => i.id),
    [filteredList],
  );

  const toggleBlankSelect = (id: number) => {
    setSelectedBlankIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleSelectAllBlank = () => {
    if (visibleBlankIds.length === 0) return;
    const allSelected = visibleBlankIds.every((id) => selectedBlankIds.includes(id));
    if (allSelected) {
      setSelectedBlankIds((prev) => prev.filter((id) => !visibleBlankIds.includes(id)));
    } else {
      setSelectedBlankIds(Array.from(new Set([...selectedBlankIds, ...visibleBlankIds])));
    }
  };

  const handleCopy = async (id: number, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  const handleScanDetected = (code: string) => {
    if (scannerTarget === 'search') {
      setSearchQuery(code);
      setFilterTab('all');
      setProdukFilter('all');
    } else if (scannerTarget === 'rangeStart') {
      setSnAwal(code);
    } else if (scannerTarget === 'rangeEnd') {
      setSnAkhir(code);
    } else if (scannerTarget === 'list') {
      setCodesRaw((prev) => {
        const existing = parseBulkSerialCodes(prev, 500);
        if (existing.some((c) => c.toLowerCase() === code.toLowerCase())) {
          return prev;
        }
        return prev.trim() ? `${prev.trim()}\n${code}` : code;
      });
    }
  };

  const produkOptionsWithStock = useMemo(() => {
    const ids = new Set(initialStok.map((s) => s.produk_id));
    return sortedProduk.filter((p) => ids.has(p.id));
  }, [initialStok, sortedProduk]);

  const statusBadgeClass = (st: StatusStokUnit) => {
    if (st === 'ready') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (st === 'blank') return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  return (
    <div className="pb-24">
      {/* Top Blue Header */}
      <div className="bg-gradient-to-br from-[#0059AD] via-[#004D97] to-[#003D7A] px-4 pb-16 pt-5 text-white md:rounded-3xl md:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/dashboard"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25 active:scale-95"
              aria-label="Kembali ke Beranda"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-extrabold tracking-tight">
                Stok Voucher &amp; IMEI
              </h1>
              <p className="truncate text-xs text-blue-100">
                SN fisik, inject massal &amp; scan barcode kamera HP
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setShowAddForm((v) => !v);
            }}
            className="shrink-0 rounded-xl bg-[#FFC107] px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
          >
            {showAddForm ? 'Tutup' : '+ Tambah SN'}
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setFilterTab('ready')}
            className={`rounded-2xl p-3 text-left transition active:scale-95 ${
              filterTab === 'ready'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'bg-white/12 text-white hover:bg-white/20'
            }`}
          >
            <p className={`text-[10px] font-bold uppercase ${filterTab === 'ready' ? 'text-emerald-700' : 'text-blue-100'}`}>
              Siap Jual
            </p>
            <p className="mt-0.5 text-lg font-extrabold tabular-nums">
              {counts.ready}
            </p>
            <p className={`truncate text-[10px] ${filterTab === 'ready' ? 'text-slate-500' : 'text-blue-100/90'}`}>
              {formatRupiah(counts.nilaiModalReady)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setFilterTab('blank')}
            className={`rounded-2xl p-3 text-left transition active:scale-95 ${
              filterTab === 'blank'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'bg-white/12 text-white hover:bg-white/20'
            }`}
          >
            <p className={`text-[10px] font-bold uppercase ${filterTab === 'blank' ? 'text-amber-700' : 'text-blue-100'}`}>
              Kosong (Blank)
            </p>
            <p className="mt-0.5 text-lg font-extrabold tabular-nums">
              {counts.blank}
            </p>
            <p className={`truncate text-[10px] ${filterTab === 'blank' ? 'text-slate-500' : 'text-blue-100/90'}`}>
              Belum di-inject
            </p>
          </button>

          <button
            type="button"
            onClick={() => setFilterTab('sold')}
            className={`rounded-2xl p-3 text-left transition active:scale-95 ${
              filterTab === 'sold'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'bg-white/12 text-white hover:bg-white/20'
            }`}
          >
            <p className={`text-[10px] font-bold uppercase ${filterTab === 'sold' ? 'text-[#0059AD]' : 'text-blue-100'}`}>
              Terjual
            </p>
            <p className="mt-0.5 text-lg font-extrabold tabular-nums">
              {counts.sold}
            </p>
            <p className={`truncate text-[10px] ${filterTab === 'sold' ? 'text-slate-500' : 'text-blue-100/90'}`}>
              Lacak komplain
            </p>
          </button>
        </div>
      </div>

      <div className="mx-4 -mt-10 space-y-4 md:mx-0">
        {notice && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-xs"
          >
            <span>✓ {notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-sm font-bold text-emerald-700">
              ×
            </button>
          </div>
        )}

        {/* Drawer / Card Tambah Stok SN & IMEI */}
        {showAddForm && (
          <div className="rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Input Stok SN / Barcode / IMEI
                </h2>
                <p className="text-[11px] text-slate-500">
                  Scan satuan berturut-turut atau input rentang seri berurutan.
                </p>
              </div>
              <div className="flex rounded-xl bg-[#F3F6FA] p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setInputMode('list')}
                  className={`rounded-lg px-2.5 py-1.5 transition ${
                    inputMode === 'list'
                      ? 'bg-[#0059AD] text-white'
                      : 'text-slate-600'
                  }`}
                >
                  Scan / Satuan
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('range')}
                  className={`rounded-lg px-2.5 py-1.5 transition ${
                    inputMode === 'range'
                      ? 'bg-[#0059AD] text-white'
                      : 'text-slate-600'
                  }`}
                >
                  Rentang Urut
                </button>
              </div>
            </div>

            {sortedProduk.length === 0 ? (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-center text-xs text-amber-800">
                Belum ada produk di katalog.{' '}
                <Link href="/dashboard/produk" className="font-extrabold underline">
                  Tambahkan Produk / Isi Standar
                </Link>{' '}
                terlebih dahulu.
              </div>
            ) : (
              <form action={addFormAction} className="mt-4 space-y-3.5">
                <input type="hidden" name="mode" value={inputMode} />

                {addState.error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                  >
                    {addState.error}
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Produk / Varian
                  </label>
                  <select
                    name="produk_id"
                    required
                    value={selectedProdukId}
                    onChange={(e) => handleSelectProdukChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-[#0059AD]"
                  >
                    {sortedProduk.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.kategori}] {p.nama} {p.varian ?? ''} — {formatRupiah(p.harga_jual)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Jenis Kode
                    </label>
                    <select
                      name="jenis_kode"
                      value={jenisKode}
                      onChange={(e) => setJenisKode(e.target.value as JenisKodeStok)}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#0059AD]"
                    >
                      <option value="sn_voucher">SN Voucher</option>
                      <option value="kartu_perdana">Kartu Perdana</option>
                      <option value="imei">IMEI HP</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Status Awal
                    </label>
                    <select
                      name="status"
                      value={statusAwal}
                      onChange={(e) => setStatusAwal(e.target.value as 'ready' | 'blank')}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#0059AD]"
                    >
                      <option value="ready">Siap Jual (Sudah Inject)</option>
                      <option value="blank">Kosong / Blank (Belum Inject)</option>
                    </select>
                  </div>
                </div>

                {inputMode === 'list' ? (
                  <div className="space-y-2 rounded-2xl bg-[#F8FAFC] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700">
                        Daftar SN / Barcode / IMEI ({listParsedCodes.length} pcs)
                      </label>
                      <button
                        type="button"
                        onClick={() => setScannerTarget('list')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0059AD] px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#004587] active:scale-95"
                      >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
                          <path d="M7 9v6M10 9v6M14 9v6M17 9v6" />
                        </svg>
                        Scan Kamera (Massal)
                      </button>
                    </div>
                    <textarea
                      name="codes_raw"
                      rows={4}
                      value={codesRaw}
                      onChange={(e) => setCodesRaw(e.target.value)}
                      placeholder="1 baris per SN/IMEI, atau pisah koma/spasi. Contoh:&#10;089620100000000101&#10;089620100000000102"
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800 outline-none focus:border-[#0059AD]"
                    />
                  </div>
                ) : (
                  <div className="space-y-2.5 rounded-2xl bg-[#F8FAFC] p-3.5">
                    <p className="text-[11px] font-bold text-[#0059AD]">
                      Masukkan Nomor Seri Awal s/d Akhir (maks 500 pcs per batch, aman 20 digit)
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          SN Awal
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            name="sn_awal"
                            value={snAwal}
                            onChange={(e) => setSnAwal(e.target.value)}
                            placeholder="089620100000000101"
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold outline-none focus:border-[#0059AD]"
                          />
                          <button
                            type="button"
                            onClick={() => setScannerTarget('rangeStart')}
                            aria-label="Scan SN Awal"
                            className="rounded-xl bg-[#EEF4FB] px-2.5 text-[#0059AD] hover:bg-[#dce8f7]"
                          >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                              <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
                              <path d="M7 9v6M12 9v6M17 9v6" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          SN Akhir
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            name="sn_akhir"
                            value={snAkhir}
                            onChange={(e) => setSnAkhir(e.target.value)}
                            placeholder="089620100000000120"
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold outline-none focus:border-[#0059AD]"
                          />
                          <button
                            type="button"
                            onClick={() => setScannerTarget('rangeEnd')}
                            aria-label="Scan SN Akhir"
                            className="rounded-xl bg-[#EEF4FB] px-2.5 text-[#0059AD] hover:bg-[#dce8f7]"
                          >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                              <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
                              <path d="M7 9v6M12 9v6M17 9v6" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>

                    {rangePreview?.error && (
                      <p className="text-[11px] font-semibold text-rose-600">
                        {rangePreview.error}
                      </p>
                    )}
                    {rangePreview?.codes && (
                      <p className="rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800">
                        Akan dibuat <strong>{rangePreview.codes.length} pcs</strong>:{' '}
                        <span className="font-mono">{rangePreview.codes[0]}</span>
                        {rangePreview.codes.length > 1
                          ? ` s/d ${rangePreview.codes[rangePreview.codes.length - 1]}`
                          : ''}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-700">
                      Modal per Unit (Rp)
                    </label>
                    <input
                      type="number"
                      name="modal_unit"
                      min={0}
                      value={modalUnit}
                      onChange={(e) => setModalUnit(e.target.value)}
                      placeholder="Mis. 2000 (blank) / 16500"
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-700">
                      Harga Jual Khusus (Opsional)
                    </label>
                    <input
                      type="number"
                      name="harga_jual_unit"
                      min={1}
                      value={hargaJualUnit}
                      onChange={(e) => setHargaJualUnit(e.target.value)}
                      placeholder="Ikut harga katalog"
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0059AD] outline-none focus:border-[#0059AD]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700">
                    Catatan (Opsional)
                  </label>
                  <input
                    type="text"
                    name="catatan"
                    maxLength={120}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Contoh: Exp Des 2027 / Garansi Resmi / Rak A"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#0059AD]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      name="catat_pengeluaran"
                      checked={catatPengeluaran}
                      onChange={(e) => setCatatPengeluaran(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#0059AD]"
                    />
                    <span>
                      Catat ke Pengeluaran ({formatRupiah(totalPreviewModal)})
                    </span>
                  </label>
                  {catatPengeluaran && (
                    <input
                      type="date"
                      name="tgl"
                      value={tglBelanja}
                      onChange={(e) => setTglBelanja(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700"
                    />
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isAdding || totalPreviewCount === 0}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0059AD] py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {isAdding ? 'Menyimpan...' : `Simpan ${totalPreviewCount} Unit Stok`}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Search & Instant Barcode Check Bar */}
        <div className="rounded-2xl bg-white p-3 shadow-xs space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2">
              <svg className="h-4 w-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari / cek SN, barcode, IMEI, atau #ID trx..."
                className="w-full bg-transparent text-xs font-medium text-slate-800 outline-none placeholder:text-slate-400"
              />
            </div>
            <button
              type="button"
              onClick={() => setScannerTarget('search')}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#0059AD] px-3 text-xs font-extrabold text-white transition hover:bg-[#004587] active:scale-95"
              title="Scan untuk cek status SN/IMEI"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
                <path d="M7 9v6M10 9v6M14 9v6M17 9v6" />
              </svg>
              Cek
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-1 gap-1 overflow-x-auto pb-0.5">
              {(['ready', 'blank', 'sold', 'all'] as FilterTab[]).map((tab) => {
                const labelMap: Record<FilterTab, string> = {
                  ready: `Siap (${counts.ready})`,
                  blank: `Blank (${counts.blank})`,
                  sold: `Terjual (${counts.sold})`,
                  all: `Semua (${counts.all})`,
                };
                const active = filterTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilterTab(tab)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition active:scale-95 ${
                      active
                        ? 'bg-[#0059AD] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {labelMap[tab]}
                  </button>
                );
              })}
            </div>

            {produkOptionsWithStock.length > 0 && (
              <select
                value={produkFilter}
                onChange={(e) => setProdukFilter(e.target.value)}
                className="max-w-[180px] rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 outline-none"
              >
                <option value="all">Semua Produk</option>
                {produkOptionsWithStock.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama} {p.varian ?? ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Action Bar Khusus Inject Voucher Blank */}
          {filterTab === 'blank' && visibleBlankIds.length > 0 && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
              <label className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <input
                  type="checkbox"
                  checked={visibleBlankIds.every((id) => selectedBlankIds.includes(id))}
                  onChange={toggleSelectAllBlank}
                  className="h-4 w-4 rounded accent-[#0059AD]"
                />
                <span>
                  {selectedBlankIds.length > 0
                    ? `${selectedBlankIds.length} blank dipilih`
                    : `Pilih semua (${visibleBlankIds.length})`}
                </span>
              </label>

              <button
                type="button"
                disabled={selectedBlankIds.length === 0}
                onClick={() => setShowInjectModal(true)}
                className="rounded-xl bg-[#0059AD] px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#004587] active:scale-95 disabled:opacity-40"
              >
                Inject Massal
              </button>
            </div>
          )}
        </div>

        {/* List Kartu Stok SN / IMEI */}
        {filteredList.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center shadow-xs">
            <p className="text-sm font-extrabold text-slate-800">
              {searchQuery
                ? 'SN / IMEI tidak ditemukan'
                : 'Belum ada stok pada kategori ini'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {searchQuery
                ? 'Coba scan ulang barcode atau ubah kata kunci pencarian.'
                : 'Tambahkan stok voucher internet, kartu perdana, atau IMEI HP menggunakan tombol + Tambah SN.'}
            </p>
            {!searchQuery && !showAddForm && (
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="mt-4 rounded-2xl bg-[#0059AD] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-95"
              >
                + Tambah SN / IMEI
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredList.map((item) => {
              const pName = item.produk
                ? `${item.produk.nama} ${item.produk.varian ?? ''}`.trim()
                : `Produk #${item.produk_id}`;
              const sellPrice = item.harga_jual_unit ?? item.produk?.harga_jual ?? 0;
              const isSelectedBlank = selectedBlankIds.includes(item.id);
              const isConfirmDel = confirmDeleteId === item.id;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border bg-white p-3.5 shadow-xs transition ${
                    isSelectedBlank ? 'border-[#0059AD] ring-1 ring-[#0059AD]/20' : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      {item.status === 'blank' && (
                        <input
                          type="checkbox"
                          checked={isSelectedBlank}
                          onChange={() => toggleBlankSelect(item.id)}
                          className="mt-1 h-4 w-4 shrink-0 rounded accent-[#0059AD]"
                          aria-label={`Pilih ${item.kode_sn}`}
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="break-all font-mono text-sm font-extrabold text-slate-900">
                            {item.kode_sn}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.id, item.kode_sn)}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                              copiedId === item.id
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-100 text-slate-500 hover:text-[#0059AD]'
                            }`}
                          >
                            {copiedId === item.id ? 'Tersalin' : 'Salin'}
                          </button>
                        </div>
                        <p className="mt-0.5 truncate text-xs font-bold text-slate-700">
                          {pName}
                          {item.produk?.operator ? ` · ${item.produk.operator}` : ''}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${statusBadgeClass(
                        item.status,
                      )}`}
                    >
                      {STATUS_STOK_LABEL[item.status]}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    <span className="rounded bg-[#EEF4FB] px-1.5 py-0.5 text-[10px] font-bold text-[#0059AD]">
                      {JENIS_KODE_LABEL[item.jenis_kode]}
                    </span>
                    <span>Modal {formatRupiah(item.modal_unit)}</span>
                    {sellPrice > 0 && (
                      <span className="font-bold text-slate-700">
                        Jual {formatRupiah(sellPrice)}
                      </span>
                    )}
                    {item.catatan && <span className="italic">“{item.catatan}”</span>}
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                    <span className="text-[10px] text-slate-400">
                      {item.status === 'sold' && item.sold_at
                        ? `Terjual ${formatTanggalWaktuWib(item.sold_at)}`
                        : item.injected_at
                          ? `Siap sejak ${formatTanggalWaktuWib(item.injected_at)}`
                          : `Masuk ${formatTanggalWaktuWib(item.created_at)}`}
                      {item.transaksi_id ? ` · Trx #${item.transaksi_id}` : ''}
                    </span>

                    <div className="flex items-center gap-2">
                      {item.status === 'ready' && (
                        <Link
                          href={`/dashboard/kasir?kategori=${encodeURIComponent(
                            item.produk?.kategori ?? 'Voucher Gosok',
                          )}&sn=${encodeURIComponent(item.kode_sn)}`}
                          className="rounded-lg bg-[#0059AD] px-2.5 py-1 text-[10px] font-extrabold text-white transition hover:bg-[#004587]"
                        >
                          Jual di Kasir
                        </Link>
                      )}

                      {item.status === 'blank' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBlankIds([item.id]);
                            setShowInjectModal(true);
                          }}
                          className="rounded-lg bg-[#FFC107] px-2.5 py-1 text-[10px] font-extrabold text-slate-900"
                        >
                          Inject
                        </button>
                      )}

                      {item.status !== 'sold' &&
                        (!isConfirmDel ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="text-[10px] font-bold text-rose-500 hover:underline"
                          >
                            Hapus
                          </button>
                        ) : (
                          <form
                            action={async () => {
                              await deleteStokUnitAction(item.id);
                              setConfirmDeleteId(null);
                              setSelectedBlankIds((prev) =>
                                prev.filter((id) => id !== item.id),
                              );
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
                        ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Inject Massal Voucher Blank */}
      {showInjectModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
          onClick={() => setShowInjectModal(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-extrabold text-slate-900">
              Inject {selectedBlankIds.length} Voucher Blank
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Ubah status voucher kosong menjadi <strong>Siap Jual</strong> setelah ditembak paket kuota.
            </p>

            <form action={injectFormAction} className="mt-4 space-y-3">
              <input
                type="hidden"
                name="unit_ids_json"
                value={JSON.stringify(selectedBlankIds)}
              />

              {injectState.error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                >
                  {injectState.error}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Pindahkan ke Produk / Varian Tujuan (Opsional)
                </label>
                <select
                  name="target_produk_id"
                  value={injectTargetProdukId}
                  onChange={(e) => setInjectTargetProdukId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-[#0059AD]"
                >
                  <option value="">Tetap produk saat ini</option>
                  {sortedProduk.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.kategori}] {p.nama} {p.varian ?? ''} — {formatRupiah(p.harga_jual)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Mode Modal
                  </label>
                  <select
                    name="mode_biaya"
                    value={injectModeBiaya}
                    onChange={(e) =>
                      setInjectModeBiaya(e.target.value as 'tambah' | 'override')
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-bold text-slate-800 outline-none"
                  >
                    <option value="tambah">+ Tambah biaya inject</option>
                    <option value="override">Ganti modal akhir</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Nominal per pcs (Rp)
                  </label>
                  <input
                    type="number"
                    name="nilai_biaya"
                    min={0}
                    value={injectNilaiBiaya}
                    onChange={(e) => setInjectNilaiBiaya(e.target.value)}
                    placeholder="Mis. 14500"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  name="catat_pengeluaran"
                  checked={injectCatatKeluar}
                  onChange={(e) => setInjectCatatKeluar(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#0059AD]"
                />
                <span>
                  Catat total biaya inject (
                  {formatRupiah(selectedBlankIds.length * Math.max(0, Number(injectNilaiBiaya) || 0))}
                  ) ke Pengeluaran
                </span>
              </label>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowInjectModal(false)}
                  className="rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isInjecting}
                  className="rounded-xl bg-[#0059AD] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#004587] disabled:opacity-60"
                >
                  {isInjecting ? 'Memproses...' : 'Aktifkan Siap Jual'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BarcodeScannerModal
        open={scannerTarget !== null}
        continuous={scannerTarget === 'list'}
        title={
          scannerTarget === 'search'
            ? 'Scan Cek Status SN / IMEI'
            : scannerTarget === 'rangeStart'
              ? 'Scan SN Awal'
              : scannerTarget === 'rangeEnd'
                ? 'Scan SN Akhir'
                : 'Scan Massal SN / Barcode'
        }
        subtitle={
          scannerTarget === 'list'
            ? 'Scan berturut-turut, kode otomatis ditambahkan ke daftar'
            : 'Arahkan kamera ke barcode voucher, perdana, atau IMEI'
        }
        onDetected={handleScanDetected}
        onClose={() => setScannerTarget(null)}
      />
    </div>
  );
}
