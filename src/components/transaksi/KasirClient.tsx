'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Produk } from '@/modules/produk/types';
import { createTransaksiAction, type ActionResult } from '@/modules/transaksi/actions';
import {
  LAYANAN_STANDAR,
  SERIALIZED_CATEGORIES,
  NOMINAL_BEBAS_EWALLET_CATEGORIES,
  EWALLET_PROVIDERS,
  getLayananIcon,
  getServiceInputConfig,
  isSerialReceiptCategory,
} from '@/modules/layanan/constants';
import { detectOperatorsFromPhone } from '@/modules/layanan/operatorDetect';
import type { OperatorItem } from '@/modules/layanan/queries';
import type { StokUnit } from '@/modules/stok/types';
import {
  pickDefaultDompetModal,
  pickDefaultDompetTerima,
  type Dompet,
} from '@/modules/dompet/types';
import type { HoldBill, NotaCartItem } from '@/modules/holdbill/types';
import {
  BANK_TUJUAN_STANDAR,
  DEFAULT_TARIF_TRANSFER,
  matchTarifTransfer,
  type TarifTransferBank,
} from '@/modules/transfer/defaults';
import { formatRupiah, todayIso } from '@/lib/format';
import { buildWhatsAppReceiptText, loadStrukSettings } from '@/lib/receipt';
import { BarcodeScannerModal } from '@/components/ui/BarcodeScannerModal';
import { NotaCheckoutSheet } from './NotaCheckoutSheet';

interface KasirClientProps {
  produkList: Produk[];
  operators: OperatorItem[];
  tarifTransferList?: TarifTransferBank[];
  stokUnits?: StokUnit[];
  dompetList?: Dompet[];
  initialHoldBills?: HoldBill[];
  kiosNama?: string | null;
  initialKategori?: string;
  initialJenis?: 'penjualan' | 'pengeluaran';
  initialNomor?: string;
}

const initialState: ActionResult = {};
const KAT_PENGELUARAN = ['Stok', 'Sewa', 'Listrik', 'Gaji', 'Transport', 'Lainnya'];
const QUICK_TRF_NOMINALS = [50000, 100000, 200000, 500000, 1000000, 2000000];
const QUICK_TAGIHAN_ADMIN = [1500, 2000, 2500, 3000, 5000];

function makeClientId(): string {
  return `it_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function KasirClient({
  produkList,
  operators,
  tarifTransferList = [],
  stokUnits = [],
  dompetList = [],
  initialHoldBills = [],
  kiosNama,
  initialKategori,
  initialJenis = 'penjualan',
  initialNomor = '',
}: KasirClientProps) {
  const activeDompet = useMemo(
    () => dompetList.filter((d) => d.aktif),
    [dompetList],
  );
  const defaultDompetTerimaId = useMemo(
    () => pickDefaultDompetTerima(dompetList),
    [dompetList],
  );

  const [jenisForm, setJenisForm] = useState<'penjualan' | 'pengeluaran'>(initialJenis);
  const [kategori, setKategori] = useState(
    initialKategori || (initialJenis === 'pengeluaran' ? 'Stok' : 'Pulsa Reguler'),
  );
  const [tgl, setTgl] = useState(() => todayIso());
  const [nomor, setNomor] = useState(initialNomor);
  const [activeGroup, setActiveGroup] = useState<string>('');
  const [productSearch, setProductSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'termurah' | 'termahal'>('termurah');
  const [selectedProdukId, setSelectedProdukId] = useState<number | null>(null);
  const [selectedStokUnitId, setSelectedStokUnitId] = useState<number | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [harga, setHarga] = useState('');
  const [modal, setModal] = useState('');
  const [ket, setKet] = useState('');
  const [receipt, setReceipt] = useState<ActionResult['saved'] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Dompet pilihan untuk transaksi saat ini
  const [dompetModalId, setDompetModalId] = useState<number | null>(() =>
    pickDefaultDompetModal({
      dompetList,
      kategori: initialKategori || 'Pulsa Reguler',
    }),
  );
  const [dompetTerimaId, setDompetTerimaId] = useState<number | null>(
    defaultDompetTerimaId,
  );
  const [userPickedModalWallet, setUserPickedModalWallet] = useState(false);

  // State Keranjang Nota & Hold Bill
  const [cart, setCart] = useState<NotaCartItem[]>([]);
  const [namaPelanggan, setNamaPelanggan] = useState('');
  const [activeHoldBillId, setActiveHoldBillId] = useState<number | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [holdListOpen, setHoldListOpen] = useState(false);

  // State khusus Transfer Bank
  const [trfBank, setTrfBank] = useState('BRI');
  const [trfCustomBank, setTrfCustomBank] = useState('');
  const [trfPenerima, setTrfPenerima] = useState('');
  const [trfNominal, setTrfNominal] = useState('');
  const [trfAdmin, setTrfAdmin] = useState('');
  const [trfModalAdmin, setTrfModalAdmin] = useState('');

  // State khusus Kalkulator Tagihan PPOB Dinamis
  const [useDynamicBill, setUseDynamicBill] = useState(false);
  const [tagihanNominal, setTagihanNominal] = useState('');
  const [tagihanAdmin, setTagihanAdmin] = useState('2500');
  const [tagihanModal, setTagihanModal] = useState('');
  const [tagihanNama, setTagihanNama] = useState('');

  const [state, formAction, isPending] = useActionState(createTransaksiAction, initialState);

  const isTransferBankMode = jenisForm === 'penjualan' && kategori === 'Trf Bank';
  const isBarcodeCategory = SERIALIZED_CATEGORIES.has(kategori);
  // Nominal bebas hanya untuk E-Wallet (Uang Digital) & Transfer Bank (form sendiri)
  const isEwalletCategory =
    jenisForm === 'penjualan' && NOMINAL_BEBAS_EWALLET_CATEGORIES.has(kategori);
  const isTagihanMode = isEwalletCategory && useDynamicBill;

  const usingDefaultTarif = tarifTransferList.length === 0;
  const effectiveTarifTiers = usingDefaultTarif
    ? DEFAULT_TARIF_TRANSFER
    : tarifTransferList;

  const serviceConfig = useMemo(() => getServiceInputConfig(kategori), [kategori]);

  // Set dompet modal otomatis mengikuti layanan/produk/bank bila user belum override manual
  const selectedProduk = useMemo(
    () => produkList.find((p) => p.id === selectedProdukId) ?? null,
    [produkList, selectedProdukId],
  );

  useEffect(() => {
    if (dompetTerimaId === null && defaultDompetTerimaId !== null) {
      setDompetTerimaId(defaultDompetTerimaId);
    }
  }, [dompetTerimaId, defaultDompetTerimaId]);

  useEffect(() => {
    if (userPickedModalWallet) return;
    if (jenisForm === 'pengeluaran') {
      setDompetModalId(defaultDompetTerimaId);
      return;
    }
    const auto = pickDefaultDompetModal({
      dompetList,
      kategori,
      produkNama: selectedProduk?.nama,
      trfBank: isTransferBankMode ? trfBank : undefined,
      hasPhysicalStok: Boolean(selectedStokUnitId),
    });
    setDompetModalId(auto);
  }, [
    userPickedModalWallet,
    jenisForm,
    kategori,
    selectedProduk?.nama,
    isTransferBankMode,
    trfBank,
    selectedStokUnitId,
    dompetList,
    defaultDompetTerimaId,
  ]);

  // Peta SN/IMEI untuk pencocokan cepat (khusus 3 kategori fisik)
  const stokByCodeMap = useMemo(() => {
    const map = new Map<string, StokUnit>();
    for (const unit of stokUnits) {
      map.set(unit.kode_sn.trim().toLowerCase(), unit);
    }
    return map;
  }, [stokUnits]);

  const readyStokByProduk = useMemo(() => {
    const map = new Map<number, StokUnit[]>();
    for (const unit of stokUnits) {
      if (unit.status !== 'ready') continue;
      const list = map.get(unit.produk_id) ?? [];
      list.push(unit);
      map.set(unit.produk_id, list);
    }
    return map;
  }, [stokUnits]);

  const matchedStokByNomor = useMemo(() => {
    if (!isBarcodeCategory) return null;
    const key = nomor.trim().toLowerCase();
    if (!key) return null;
    return stokByCodeMap.get(key) ?? null;
  }, [isBarcodeCategory, nomor, stokByCodeMap]);

  const detectedOperators = useMemo(() => {
    if (jenisForm !== 'penjualan' || !serviceConfig.detectOperator) return [];
    return detectOperatorsFromPhone(nomor, operators);
  }, [jenisForm, serviceConfig.detectOperator, nomor, operators]);

  const detectedOperator = detectedOperators.length > 0 ? detectedOperators.join(' / ') : null;

  const activeIcon =
    jenisForm === 'penjualan' ? getLayananIcon(kategori) : '/assets/icons/finance.png';

  const baseCategoryProducts = useMemo(() => {
    if (jenisForm !== 'penjualan') return [];
    const byKategori = produkList.filter((p) => p.aktif && p.kategori === kategori);
    return detectedOperators.length > 0
      ? byKategori.filter((p) =>
          detectedOperators.some(
            (op) =>
              (p.operator ?? '').toLowerCase() === op.toLowerCase() ||
              p.nama.toLowerCase().includes(op.toLowerCase()),
          ),
        )
      : byKategori;
  }, [produkList, jenisForm, kategori, detectedOperators]);

  const productGroups = useMemo(
    () => Array.from(new Set(baseCategoryProducts.map((p) => p.nama))),
    [baseCategoryProducts],
  );

  const effectiveGroup = useMemo(() => {
    if (productGroups.length === 0) return '';
    if (activeGroup && productGroups.includes(activeGroup)) return activeGroup;
    return productGroups[0];
  }, [productGroups, activeGroup]);

  const visibleVariants = useMemo(() => {
    if (jenisForm !== 'penjualan') return [];
    const q = productSearch.trim().toLowerCase();
    const list = q
      ? baseCategoryProducts.filter(
          (p) =>
            (p.varian ?? '').toLowerCase().includes(q) ||
            p.nama.toLowerCase().includes(q),
        )
      : baseCategoryProducts.filter((p) => p.nama === effectiveGroup);

    return [...list].sort((a, b) =>
      sortOrder === 'termurah' ? a.harga_jual - b.harga_jual : b.harga_jual - a.harga_jual,
    );
  }, [jenisForm, baseCategoryProducts, effectiveGroup, productSearch, sortOrder]);

  // Auto-cocokkan produk saat SN discan/diketik (khusus kategori fisik)
  useEffect(() => {
    if (jenisForm !== 'penjualan' || !isBarcodeCategory) {
      if (selectedStokUnitId !== null) {
        setSelectedStokUnitId(null);
      }
      return;
    }
    if (!matchedStokByNomor || matchedStokByNomor.status !== 'ready') {
      if (selectedStokUnitId !== null) {
        setSelectedStokUnitId(null);
      }
      return;
    }
    const targetProduk = produkList.find(
      (p) => p.id === matchedStokByNomor.produk_id,
    );
    if (!targetProduk) return;

    setActiveGroup(targetProduk.nama);
    setSelectedProdukId(targetProduk.id);
    setSelectedStokUnitId(matchedStokByNomor.id);
    setHarga(String(matchedStokByNomor.harga_jual_unit ?? targetProduk.harga_jual));
    setModal(String(matchedStokByNomor.modal_unit));
    setKet(
      targetProduk.varian
        ? `${targetProduk.nama} ${targetProduk.varian}`
        : targetProduk.nama,
    );
    setUserPickedModalWallet(false);
  }, [
    jenisForm,
    isBarcodeCategory,
    matchedStokByNomor,
    produkList,
    selectedStokUnitId,
  ]);

  // Reset pilihan produk jika daftar varian berubah dan produk tsb tidak ada lagi
  useEffect(() => {
    if (
      matchedStokByNomor?.status === 'ready' &&
      selectedProdukId === matchedStokByNomor.produk_id
    ) {
      return;
    }
    if (selectedProdukId && !visibleVariants.some((p) => p.id === selectedProdukId)) {
      setSelectedProdukId(null);
      setSelectedStokUnitId(null);
      setHarga('');
      setModal('');
      setKet('');
    }
  }, [visibleVariants, selectedProdukId, matchedStokByNomor]);

  const resetCurrentItemInputs = () => {
    setNomor('');
    setSelectedProdukId(null);
    setSelectedStokUnitId(null);
    setHarga('');
    setModal('');
    setKet('');
    setProductSearch('');
    setTrfNominal('');
    setTrfAdmin('');
    setTrfModalAdmin('');
    setTrfPenerima('');
    setTagihanNominal('');
    setTagihanModal('');
    setTagihanNama('');
    setUserPickedModalWallet(false);
  };

  // Auto-reset form & buka struk setelah simpan langsung 1 item
  useEffect(() => {
    if (state.saved) {
      setReceipt(state.saved);
      resetCurrentItemInputs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.saved]);

  const selectedProdukReadyUnits = useMemo(
    () => (selectedProduk ? readyStokByProduk.get(selectedProduk.id) ?? [] : []),
    [selectedProduk, readyStokByProduk],
  );

  const handleSelectVarian = (p: Produk) => {
    setSelectedProdukId(p.id);
    setSelectedStokUnitId(null);
    setHarga(String(p.harga_jual));
    setModal(String(p.modal));
    setKet(p.varian ? `${p.nama} ${p.varian}` : p.nama);
    setUserPickedModalWallet(false);
  };

  const handlePickStokUnit = (unit: StokUnit, prod: Produk) => {
    setNomor(unit.kode_sn);
    setSelectedProdukId(prod.id);
    setSelectedStokUnitId(unit.id);
    setHarga(String(unit.harga_jual_unit ?? prod.harga_jual));
    setModal(String(unit.modal_unit));
    setKet(prod.varian ? `${prod.nama} ${prod.varian}` : prod.nama);
    setUserPickedModalWallet(false);
  };

  const handleTrfNominalChange = (rawVal: string) => {
    setTrfNominal(rawVal);
    const num = Number(rawVal);
    const matched = matchTarifTransfer(num, effectiveTarifTiers);
    if (matched) {
      setTrfAdmin(String(matched.tier.tarif_admin));
      setTrfModalAdmin(String(matched.tier.modal_admin));
    } else if (!rawVal) {
      setTrfAdmin('');
      setTrfModalAdmin('');
    }
  };

  const handleSwitchKategori = (nextKat: string) => {
    setKategori(nextKat);
    setActiveGroup('');
    setSelectedProdukId(null);
    setSelectedStokUnitId(null);
    setHarga('');
    setModal('');
    setKet('');
    setUseDynamicBill(false);
    setTagihanNominal('');
    setTagihanModal('');
    setTagihanNama('');
    setUserPickedModalWallet(false);
  };

  // Perhitungan Transfer Bank
  const trfNominalNum = Math.max(0, Number(trfNominal) || 0);
  const trfAdminNum = Math.max(0, Number(trfAdmin) || 0);
  const trfModalAdminNum = Math.max(0, Number(trfModalAdmin) || 0);
  const trfTotalHarga = trfNominalNum > 0 ? trfNominalNum + trfAdminNum : 0;
  const trfTotalModal = trfNominalNum > 0 ? trfNominalNum + trfModalAdminNum : 0;
  const trfMatchedTier = useMemo(
    () => matchTarifTransfer(trfNominalNum, effectiveTarifTiers),
    [trfNominalNum, effectiveTarifTiers],
  );
  const trfBankLabel =
    trfBank === 'Bank Lainnya'
      ? trfCustomBank.trim() || 'Bank Lainnya'
      : trfBank;
  const trfKet =
    trfNominalNum > 0
      ? `Transfer ${trfBankLabel}${trfPenerima.trim() ? ` - ${trfPenerima.trim()}` : ''} (${formatRupiah(trfNominalNum)})`
      : '';

  // Perhitungan Tagihan PPOB Dinamis (BPJS, PDAM, PLN Pasca, dll.)
  const tagihanNominalNum = Math.max(0, Number(tagihanNominal) || 0);
  const tagihanAdminNum = Math.max(0, Number(tagihanAdmin) || 0);
  const tagihanModalNum =
    tagihanModal.trim() === ''
      ? tagihanNominalNum
      : Math.max(0, Number(tagihanModal) || 0);
  const tagihanTotalHarga = tagihanNominalNum > 0 ? tagihanNominalNum + tagihanAdminNum : 0;
  const tagihanKet =
    tagihanNominalNum > 0
      ? `${kategori}${tagihanNama.trim() ? ` - ${tagihanNama.trim()}` : ''} (${formatRupiah(tagihanNominalNum)})`
      : '';

  const needNomorButEmpty =
    jenisForm === 'penjualan' &&
    serviceConfig.requireTarget &&
    !nomor.trim() &&
    !selectedStokUnitId;

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Tambahkan item saat ini ke Keranjang Nota
  const handleAddToCart = (openCheckoutAfter = false) => {
    let newItem: NotaCartItem | null = null;

    if (isTransferBankMode) {
      if (needNomorButEmpty) {
        return showNotice(`Isi ${serviceConfig.label} terlebih dahulu.`);
      }
      if (trfNominalNum <= 0 || trfModalAdminNum > trfAdminNum) {
        return showNotice('Periksa kembali nominal & biaya admin transfer.');
      }
      newItem = {
        clientId: makeClientId(),
        kategori,
        ket: trfKet.slice(0, 80),
        nomor: nomor.trim() || null,
        harga: trfTotalHarga,
        modal: trfTotalModal,
        dompetModalId,
        stokUnitId: null,
      };
    } else if (isTagihanMode) {
      if (needNomorButEmpty) {
        return showNotice(`Isi ${serviceConfig.label} terlebih dahulu.`);
      }
      if (tagihanNominalNum <= 0 || tagihanModalNum > tagihanTotalHarga) {
        return showNotice('Periksa kembali nominal tagihan & modal.');
      }
      newItem = {
        clientId: makeClientId(),
        kategori,
        ket: tagihanKet.slice(0, 80),
        nomor: nomor.trim() || null,
        harga: tagihanTotalHarga,
        modal: tagihanModalNum,
        dompetModalId,
        stokUnitId: null,
      };
    } else if (selectedProduk) {
      if (needNomorButEmpty) {
        return showNotice(`Isi ${serviceConfig.label} terlebih dahulu.`);
      }
      const h = Number(harga) || selectedProduk.harga_jual;
      const m = Number(modal) >= 0 ? Number(modal) : selectedProduk.modal;
      if (
        selectedStokUnitId &&
        cart.some((it) => it.stokUnitId === selectedStokUnitId)
      ) {
        return showNotice('Stok SN tersebut sudah ada di dalam nota.');
      }
      newItem = {
        clientId: makeClientId(),
        kategori,
        ket: (ket || (selectedProduk.varian ? `${selectedProduk.nama} ${selectedProduk.varian}` : selectedProduk.nama)).slice(0, 80),
        nomor: nomor.trim() || null,
        harga: h,
        modal: m,
        dompetModalId,
        stokUnitId: selectedStokUnitId,
      };
    }

    if (!newItem) return;

    setCart((prev) => [...prev, newItem!]);
    resetCurrentItemInputs();
    if (openCheckoutAfter) {
      setCheckoutOpen(true);
    } else {
      showNotice(`"${newItem.ket}" ditambahkan ke Nota (${cart.length + 1} item).`);
    }
  };

  const handleShareWa = () => {
    if (!receipt) return;
    const struk = loadStrukSettings(kiosNama);
    const text = buildWhatsAppReceiptText({
      kiosNama: struk.headerName,
      alamat: struk.alamat,
      footer: struk.footer,
      tgl: receipt.tgl,
      kategori: receipt.kategori,
      produk: receipt.ket || receipt.kategori,
      nomor: receipt.nomor,
      harga: receipt.harga,
    });
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const renderWalletSelector = (mode: 'penjualan' | 'pengeluaran') => {
    if (activeDompet.length === 0) return null;
    return (
      <div className="space-y-2 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-600">
              {mode === 'pengeluaran' ? 'Ambil dari Dompet' : 'Sumber Modal (Dompet)'}
            </span>
            <Link
              href="/dashboard/dompet"
              className="text-[10px] font-bold text-[#0059AD] hover:underline"
            >
              Atur Dompet
            </Link>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeDompet.map((d) => {
              const active = dompetModalId === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setUserPickedModalWallet(true);
                    setDompetModalId(d.id);
                  }}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition active:scale-95 ${
                    active
                      ? 'bg-[#0059AD] text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {d.nama}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setUserPickedModalWallet(true);
                setDompetModalId(null);
              }}
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                dompetModalId === null
                  ? 'bg-slate-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-500'
              }`}
            >
              {selectedStokUnitId ? 'Stok Fisik' : 'Tanpa Dompet'}
            </button>
          </div>
        </div>

        {mode === 'penjualan' && cart.length === 0 && (
          <div className="border-t border-slate-200/70 pt-2">
            <span className="mb-1 block text-[10px] font-extrabold uppercase tracking-wide text-slate-600">
              Uang Masuk ke Dompet
            </span>
            <div className="flex flex-wrap gap-1.5">
              {activeDompet.map((d) => {
                const active = dompetTerimaId === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDompetTerimaId(d.id)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition active:scale-95 ${
                      active
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {d.nama}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSaleActionButtons = (
    disabled: boolean,
    directLabel: string,
    totalPreview: number,
  ) => (
    <div className="grid grid-cols-3 gap-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => handleAddToCart(false)}
        className="rounded-2xl border-2 border-[#0059AD] bg-white px-2 py-3 text-xs font-extrabold text-[#0059AD] transition hover:bg-[#EEF4FB] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
      >
        + Nota
      </button>

      {cart.length > 0 ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleAddToCart(true)}
          className="col-span-2 flex items-center justify-between rounded-2xl bg-[#0059AD] px-4 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span className="truncate pr-1">Masuk &amp; Bayar ({cart.length + 1})</span>
          <span className="shrink-0 rounded-lg bg-[#FFC107] px-2 py-0.5 text-[11px] font-extrabold text-slate-900">
            {formatRupiah(totalPreview)}
          </span>
        </button>
      ) : (
        <button
          type="submit"
          disabled={isPending || disabled}
          className="col-span-2 flex items-center justify-between rounded-2xl bg-[#0059AD] px-4 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span className="flex items-center gap-1.5 truncate pr-1">
            {isPending && (
              <svg className="h-3.5 w-3.5 shrink-0 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
                <path className="opacity-90" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3Z" />
              </svg>
            )}
            <span className="truncate">{isPending ? 'Menyimpan...' : directLabel}</span>
          </span>
          <span className="shrink-0 rounded-lg bg-[#FFC107] px-2 py-0.5 text-[11px] font-extrabold text-slate-900">
            {formatRupiah(totalPreview)}
          </span>
        </button>
      )}
    </div>
  );

  return (
    <div className={cart.length > 0 ? 'pb-28' : 'pb-10'}>
      {/* Top Blue Header */}
      <div className="bg-gradient-to-br from-[#0059AD] via-[#004D97] to-[#003D7A] px-4 pb-16 pt-4 text-white md:rounded-3xl md:px-6 md:pt-5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/dashboard"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25 active:scale-95"
            aria-label="Kembali ke Beranda"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>

          <div className="flex items-center gap-1.5">
            {jenisForm === 'penjualan' && (
              <button
                type="button"
                onClick={() => setHoldListOpen(true)}
                className={`rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition active:scale-95 ${
                  initialHoldBills.length > 0
                    ? 'bg-[#FFC107] text-slate-900'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                Hold{initialHoldBills.length > 0 ? ` (${initialHoldBills.length})` : ''}
              </button>
            )}
            <Link
              href="/dashboard/dompet"
              className="rounded-xl bg-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/25 active:scale-95"
            >
              Dompet
            </Link>
            {jenisForm === 'penjualan' && SERIALIZED_CATEGORIES.has(kategori) && (
              <Link
                href="/dashboard/stok-voucher"
                className="rounded-xl bg-[#FFC107] px-2.5 py-1.5 text-[11px] font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
              >
                Stok SN
              </Link>
            )}
            <Link
              href={isTransferBankMode ? '/dashboard/tarif-transfer' : '/dashboard/produk'}
              className="rounded-xl bg-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/25 active:scale-95"
            >
              {isTransferBankMode ? 'Tarif' : 'Produk'}
            </Link>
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
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-lg font-extrabold leading-tight">
                {jenisForm === 'pengeluaran' ? 'Catat Pengeluaran' : kategori}
              </h1>
              {detectedOperator && (
                <span className="rounded-full bg-[#FFC107] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-900">
                  {detectedOperator}
                </span>
              )}
            </div>
            <p className="text-xs text-blue-100">
              {jenisForm === 'penjualan'
                ? 'Catat cepat 1 item atau gabung ke Nota (+ Nota / Hold Bill)'
                : 'Catat biaya stok & operasional konter'}
            </p>
          </div>
        </div>
      </div>

      {/* Floating Form */}
      <div className="mx-4 -mt-11 space-y-4 md:mx-0">
        {notice && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 shadow-sm"
          >
            <span>✓ {notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-sm font-bold text-emerald-700"
            >
              ×
            </button>
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <input type="hidden" name="jenis" value={jenisForm} />
          <input type="hidden" name="stok_unit_id" value={selectedStokUnitId ?? ''} />
          <input type="hidden" name="dompet_modal_id" value={dompetModalId ?? ''} />
          <input type="hidden" name="dompet_terima_id" value={dompetTerimaId ?? ''} />
          <input type="hidden" name="nama_pelanggan" value={namaPelanggan} />

          <div className="rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70">
            {state.error && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
              >
                {state.error}
              </div>
            )}

            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                {jenisForm === 'penjualan' ? serviceConfig.label : 'Kategori Pengeluaran'}
              </span>
              <div className="flex rounded-lg bg-[#F3F6FA] p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setJenisForm('penjualan');
                    handleSwitchKategori(initialKategori || 'Pulsa Reguler');
                  }}
                  className={`rounded-md px-2.5 py-1 transition ${
                    jenisForm === 'penjualan'
                      ? 'bg-[#0059AD] text-white'
                      : 'text-slate-500'
                  }`}
                >
                  Penjualan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setJenisForm('pengeluaran');
                    setKategori('Stok');
                    setSelectedProdukId(null);
                    setSelectedStokUnitId(null);
                    setHarga('');
                    setModal('');
                    setKet('');
                    setUserPickedModalWallet(false);
                  }}
                  className={`rounded-md px-2.5 py-1 transition ${
                    jenisForm === 'pengeluaran'
                      ? 'bg-[#0059AD] text-white'
                      : 'text-slate-500'
                  }`}
                >
                  Pengeluaran
                </button>
              </div>
            </div>

            {jenisForm === 'penjualan' && (
              <div className="mb-3 space-y-2">
                <div className="flex items-center gap-2 rounded-2xl border-2 border-[#0059AD] bg-white px-3 py-2.5">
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
                    maxLength={60}
                    required={serviceConfig.requireTarget && !selectedStokUnitId}
                    value={nomor}
                    onChange={(e) => setNomor(e.target.value)}
                    placeholder={serviceConfig.placeholder}
                    className="min-w-0 flex-1 bg-transparent text-base font-bold tracking-wide text-slate-900 outline-none placeholder:text-sm placeholder:font-normal placeholder:text-slate-400"
                  />
                  {nomor && (
                    <button
                      type="button"
                      onClick={() => {
                        setNomor('');
                        setSelectedStokUnitId(null);
                      }}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs text-slate-500 hover:bg-slate-100"
                      aria-label="Hapus nomor"
                    >
                      ×
                    </button>
                  )}
                  {isBarcodeCategory && (
                    <button
                      type="button"
                      onClick={() => setScannerOpen(true)}
                      title="Scan Barcode / SN"
                      aria-label="Scan Barcode"
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-[#EEF4FB] px-2.5 text-[11px] font-extrabold text-[#0059AD] transition hover:bg-[#dce8f7] active:scale-95"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                        <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
                        <path d="M7 9v6M10 9v6M14 9v6M17 9v6" />
                      </svg>
                      <span>Scan</span>
                    </button>
                  )}
                </div>

                {matchedStokByNomor && matchedStokByNomor.status === 'ready' && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-800">
                    <span className="truncate">
                      ✓ Stok SN/IMEI cocok:{' '}
                      {matchedStokByNomor.produk
                        ? `${matchedStokByNomor.produk.nama} ${matchedStokByNomor.produk.varian ?? ''}`.trim()
                        : 'Unit Siap Jual'}{' '}
                      · Modal {formatRupiah(matchedStokByNomor.modal_unit)}
                    </span>
                    <span className="shrink-0 rounded-full bg-emerald-200/70 px-2 py-0.5 text-[10px]">
                      Siap Jual
                    </span>
                  </div>
                )}

                {matchedStokByNomor && matchedStokByNomor.status === 'blank' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                    Voucher ini masih berstatus <strong>Kosong (Blank)</strong>. Aktifkan/inject dulu di{' '}
                    <Link href="/dashboard/stok-voucher" className="underline">
                      Stok SN
                    </Link>{' '}
                    atau lanjut catat aktivasi manual.
                  </div>
                )}
              </div>
            )}

            {/* Dropdown Layanan selalu aktif agar 1 pelanggan bisa ganti layanan di tengah nota */}
            <div className="flex items-center gap-2">
              <select
                name="kategori"
                value={kategori}
                onChange={(e) => {
                  if (jenisForm === 'penjualan') {
                    handleSwitchKategori(e.target.value);
                  } else {
                    setKategori(e.target.value);
                  }
                }}
                className="min-w-0 flex-1 rounded-xl bg-[#EEF4FB] px-3 py-2 text-xs font-bold text-[#0059AD] outline-none"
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

              <input
                type="date"
                name="tgl"
                value={tgl}
                onChange={(e) => setTgl(e.target.value)}
                required
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-[#0059AD]"
              />
            </div>

            {isEwalletCategory && (
              <div className="mt-2 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setUseDynamicBill((v) => !v)}
                  className="text-[11px] font-bold text-[#0059AD] hover:underline"
                >
                  {useDynamicBill ? '← Kembali ke Pilihan Nominal' : '+ Input Nominal Bebas E-Wallet'}
                </button>
              </div>
            )}
          </div>

          {/* Mode Transfer Bank */}
          {isTransferBankMode && (
            <div className="space-y-4">
              <div className="space-y-4 rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">Transfer Bank</h2>
                    <p className="text-[11px] text-slate-500">
                      {usingDefaultTarif
                        ? 'Memakai tarif standar · Ubah di pengaturan Tarif'
                        : 'Tarif admin otomatis dihitung dari pengaturan kontermu'}
                    </p>
                  </div>
                  <Link
                    href="/dashboard/tarif-transfer"
                    className="shrink-0 rounded-xl bg-[#EEF4FB] px-3 py-1.5 text-[11px] font-extrabold text-[#0059AD]"
                  >
                    Atur Tarif
                  </Link>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-slate-600">
                    Pilih Bank Tujuan
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {BANK_TUJUAN_STANDAR.map((bank) => {
                      const active = trfBank === bank;
                      return (
                        <button
                          key={bank}
                          type="button"
                          onClick={() => {
                            setTrfBank(bank);
                            setUserPickedModalWallet(false);
                          }}
                          className={`rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                            active
                              ? 'bg-[#0059AD] text-white shadow-xs'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {bank}
                        </button>
                      );
                    })}
                  </div>
                  {trfBank === 'Bank Lainnya' && (
                    <input
                      type="text"
                      value={trfCustomBank}
                      onChange={(e) => setTrfCustomBank(e.target.value)}
                      maxLength={30}
                      placeholder="Ketik nama bank tujuan (mis. Bank Sumut)"
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold outline-none focus:border-[#0059AD]"
                    />
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Nominal Transfer (Rp)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    required={isTransferBankMode}
                    value={trfNominal}
                    onChange={(e) => handleTrfNominalChange(e.target.value)}
                    placeholder="Contoh: 500000"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-base font-extrabold text-slate-900 outline-none focus:border-[#0059AD]"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {QUICK_TRF_NOMINALS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handleTrfNominalChange(String(amt))}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                          trfNominalNum === amt
                            ? 'bg-[#FFC107] text-slate-900'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {amt >= 1000000 ? `${amt / 1000000} Jt` : `${amt / 1000} rb`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Biaya Admin (Pelanggan)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={trfAdmin}
                      onChange={(e) => setTrfAdmin(e.target.value)}
                      placeholder="0"
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-extrabold text-[#0059AD] outline-none focus:border-[#0059AD]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Modal Admin Bank (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={trfModalAdmin}
                      onChange={(e) => setTrfModalAdmin(e.target.value)}
                      placeholder="0"
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-[#0059AD]"
                    />
                  </div>
                </div>

                {trfMatchedTier && (
                  <p className="rounded-xl bg-[#EEF4FB] px-3 py-2 text-[11px] font-medium text-[#0059AD]">
                    {trfMatchedTier.isFallback
                      ? `Tarif terdekat dipakai (${formatRupiah(trfMatchedTier.tier.min_nominal)} – ${formatRupiah(trfMatchedTier.tier.max_nominal)})`
                      : `Sesuai tarif rentang ${formatRupiah(trfMatchedTier.tier.min_nominal)} – ${formatRupiah(trfMatchedTier.tier.max_nominal)}`}
                  </p>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Nama Pemilik Rekening (Opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={trfPenerima}
                    onChange={(e) => setTrfPenerima(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#0059AD]"
                  />
                </div>
              </div>

              {trfNominalNum > 0 && (
                <div className="space-y-3 rounded-2xl border border-[#0059AD]/20 bg-white p-4 shadow-sm">
                  <input type="hidden" name="harga" value={trfTotalHarga} />
                  <input type="hidden" name="modal" value={trfTotalModal} />
                  <input type="hidden" name="ket" value={trfKet} />

                  <div className="space-y-1.5 rounded-xl bg-[#F8FAFC] p-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Bayar Pelanggan</span>
                      <span className="font-extrabold text-[#0059AD]">
                        {formatRupiah(trfTotalHarga)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Modal Keluar</span>
                      <span className="font-bold text-slate-700">
                        {formatRupiah(trfTotalModal)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-1.5">
                      <span className="font-bold text-slate-700">Laba Bersih</span>
                      <span
                        className={`font-extrabold ${
                          trfTotalHarga >= trfTotalModal ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {formatRupiah(trfTotalHarga - trfTotalModal)}
                      </span>
                    </div>
                  </div>

                  {renderWalletSelector('penjualan')}

                  {needNomorButEmpty && (
                    <p className="text-center text-xs font-semibold text-amber-700">
                      Isi {serviceConfig.label} terlebih dahulu.
                    </p>
                  )}

                  {trfModalAdminNum > trfAdminNum && (
                    <p className="text-center text-xs font-semibold text-rose-600">
                      Modal admin tidak boleh lebih besar dari biaya admin pelanggan.
                    </p>
                  )}

                  {renderSaleActionButtons(
                    needNomorButEmpty || trfNominalNum <= 0 || trfModalAdminNum > trfAdminNum,
                    `Catat Trf ${trfBankLabel}`,
                    trfTotalHarga,
                  )}
                </div>
              )}
            </div>
          )}

          {/* Nominal Bebas E-Wallet (DANA, OVO, GoPay, ShopeePay, LinkAja) */}
          {isTagihanMode && (
            <div className="space-y-4">
              <div className="space-y-3.5 rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Top Up E-Wallet Nominal Bebas
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Pilih E-Wallet, isi nominal top up &amp; biaya admin konter.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {EWALLET_PROVIDERS.map((ew) => (
                    <button
                      key={ew}
                      type="button"
                      onClick={() => setTagihanNama(ew)}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                        tagihanNama === ew
                          ? 'bg-[#0059AD] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {ew}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Nominal Top Up (Rp)
                  </label>
                  <input
                    type="number"
                    min={100}
                    required={isTagihanMode}
                    value={tagihanNominal}
                    onChange={(e) => {
                      setTagihanNominal(e.target.value);
                      if (tagihanModal === '' || tagihanModal === tagihanNominal) {
                        setTagihanModal(e.target.value);
                      }
                    }}
                    placeholder="Contoh: 150000"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-base font-extrabold text-slate-900 outline-none focus:border-[#0059AD]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Biaya Admin Konter (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={tagihanAdmin}
                      onChange={(e) => setTagihanAdmin(e.target.value)}
                      placeholder="2500"
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-extrabold text-[#0059AD] outline-none focus:border-[#0059AD]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Modal Keluar Dompet (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={tagihanModal}
                      onChange={(e) => setTagihanModal(e.target.value)}
                      placeholder={tagihanNominal || 'Ikut nominal tagihan'}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-[#0059AD]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TAGIHAN_ADMIN.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTagihanAdmin(String(amt))}
                      className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition ${
                        tagihanAdminNum === amt
                          ? 'bg-[#FFC107] text-slate-900'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Admin {amt.toLocaleString('id-ID')}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Jenis E-Wallet / Keterangan
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={tagihanNama}
                    onChange={(e) => setTagihanNama(e.target.value)}
                    placeholder="Contoh: DANA / E-Wallet lain"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#0059AD]"
                  />
                </div>
              </div>

              {tagihanNominalNum > 0 && (
                <div className="space-y-3 rounded-2xl border border-[#0059AD]/20 bg-white p-4 shadow-sm">
                  <input type="hidden" name="harga" value={tagihanTotalHarga} />
                  <input type="hidden" name="modal" value={tagihanModalNum} />
                  <input type="hidden" name="ket" value={tagihanKet} />

                  <div className="space-y-1.5 rounded-xl bg-[#F8FAFC] p-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Bayar Pelanggan</span>
                      <span className="font-extrabold text-[#0059AD]">
                        {formatRupiah(tagihanTotalHarga)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Modal Keluar</span>
                      <span className="font-bold text-slate-700">
                        {formatRupiah(tagihanModalNum)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-1.5">
                      <span className="font-bold text-slate-700">Laba Bersih</span>
                      <span
                        className={`font-extrabold ${
                          tagihanTotalHarga >= tagihanModalNum
                            ? 'text-emerald-600'
                            : 'text-rose-600'
                        }`}
                      >
                        {formatRupiah(tagihanTotalHarga - tagihanModalNum)}
                      </span>
                    </div>
                  </div>

                  {renderWalletSelector('penjualan')}

                  {needNomorButEmpty && (
                    <p className="text-center text-xs font-semibold text-amber-700">
                      Isi {serviceConfig.label} terlebih dahulu.
                    </p>
                  )}

                  {tagihanModalNum > tagihanTotalHarga && (
                    <p className="text-center text-xs font-semibold text-rose-600">
                      Modal tidak boleh lebih besar dari total bayar pelanggan.
                    </p>
                  )}

                  {renderSaleActionButtons(
                    needNomorButEmpty ||
                      tagihanNominalNum <= 0 ||
                      tagihanModalNum > tagihanTotalHarga,
                    `Catat ${kategori}`,
                    tagihanTotalHarga,
                  )}
                </div>
              )}
            </div>
          )}

          {/* Pill Tabs Nama Produk */}
          {!isTransferBankMode &&
            !isTagihanMode &&
            jenisForm === 'penjualan' &&
            productGroups.length > 0 &&
            !productSearch.trim() && (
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
                      className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition active:scale-95 ${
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
          {!isTransferBankMode &&
            !isTagihanMode &&
            jenisForm === 'penjualan' &&
            baseCategoryProducts.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex flex-1 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2">
                  <svg className="h-4 w-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Cari produk atau nominal"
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
          {!isTransferBankMode && !isTagihanMode && jenisForm === 'penjualan' && (
            <div className="space-y-2.5">
              {visibleVariants.length > 0 ? (
                visibleVariants.map((p) => {
                  const isSelected = selectedProdukId === p.id;
                  const readyCount = readyStokByProduk.get(p.id)?.length ?? 0;
                  const displayModal =
                    isSelected && selectedStokUnitId && matchedStokByNomor?.produk_id === p.id
                      ? matchedStokByNomor.modal_unit
                      : p.modal;
                  const displayHarga =
                    isSelected && selectedStokUnitId && matchedStokByNomor?.produk_id === p.id
                      ? matchedStokByNomor.harga_jual_unit ?? p.harga_jual
                      : p.harga_jual;
                  const laba = displayHarga - displayModal;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectVarian(p)}
                      className={`flex w-full items-center justify-between rounded-2xl border bg-white px-4 py-3.5 text-left shadow-xs transition active:scale-[0.99] ${
                        isSelected
                          ? 'border-[#0059AD] ring-2 ring-[#0059AD]/20'
                          : 'border-slate-200/80 hover:border-[#0059AD]/50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-sm font-extrabold text-slate-900">
                          {p.varian ? `${p.nama} ${p.varian}` : p.nama}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            <span>⚡</span>
                            <span>
                              Modal {formatRupiah(displayModal)} · Laba {formatRupiah(laba)}
                            </span>
                          </span>
                          {readyCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FB] px-2 py-0.5 text-[10px] font-extrabold text-[#0059AD]">
                              Stok SN: {readyCount}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-base font-extrabold tabular-nums text-[#0059AD]">
                          {displayHarga.toLocaleString('id-ID')}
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
                    Belum ada produk {kategori}
                    {detectedOperator ? ` untuk ${detectedOperator}` : ''}.
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Tambahkan di{' '}
                    <Link href="/dashboard/produk" className="font-semibold text-[#0059AD] underline">
                      Katalog Produk
                    </Link>
                    {isEwalletCategory ? (
                      <>
                        {' '}atau klik{' '}
                        <button
                          type="button"
                          onClick={() => setUseDynamicBill(true)}
                          className="font-semibold text-[#0059AD] underline"
                        >
                          Input Nominal Bebas E-Wallet
                        </button>
                      </>
                    ) : null}
                    .
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Konfirmasi Penjualan Produk Varian */}
          {!isTransferBankMode &&
            !isTagihanMode &&
            jenisForm === 'penjualan' &&
            selectedProduk && (
              <div className="space-y-3 rounded-2xl border border-[#0059AD]/20 bg-white p-4 shadow-sm">
                <input type="hidden" name="harga" value={harga} />
                <input type="hidden" name="modal" value={modal} />
                <input type="hidden" name="ket" value={ket} />

                {selectedProdukReadyUnits.length > 0 && (
                  <div className="space-y-2 rounded-xl bg-[#F8FAFC] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-slate-700">
                        Pilih SN / IMEI Fisik ({selectedProdukReadyUnits.length} siap jual)
                      </span>
                      {isBarcodeCategory && (
                        <button
                          type="button"
                          onClick={() => setScannerOpen(true)}
                          className="rounded-lg bg-[#EEF4FB] px-2.5 py-1 text-[10px] font-extrabold text-[#0059AD]"
                        >
                          Scan SN
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedProdukReadyUnits.slice(0, 8).map((unit) => {
                        const active = selectedStokUnitId === unit.id;
                        return (
                          <button
                            key={unit.id}
                            type="button"
                            onClick={() => handlePickStokUnit(unit, selectedProduk)}
                            className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold transition active:scale-95 ${
                              active
                                ? 'border-[#0059AD] bg-[#0059AD] text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-[#0059AD]'
                            }`}
                          >
                            {unit.kode_sn}
                          </button>
                        );
                      })}
                      {selectedProdukReadyUnits.length > 8 && (
                        <Link
                          href={`/dashboard/stok-voucher?produk=${selectedProduk.id}`}
                          className="rounded-lg border border-dashed border-[#0059AD]/40 px-2.5 py-1 text-[10px] font-bold text-[#0059AD]"
                        >
                          +{selectedProdukReadyUnits.length - 8} lainnya
                        </Link>
                      )}
                    </div>
                  </div>
                )}

                {renderWalletSelector('penjualan')}

                {needNomorButEmpty && (
                  <p className="text-center text-xs font-semibold text-amber-700">
                    Isi {serviceConfig.label} terlebih dahulu sebelum mencatat transaksi.
                  </p>
                )}

                {renderSaleActionButtons(
                  needNomorButEmpty,
                  `Catat: ${selectedProduk.nama} ${selectedProduk.varian ?? ''}`,
                  Number(harga) || selectedProduk.harga_jual,
                )}
              </div>
            )}

          {/* Input Manual Khusus Pengeluaran */}
          {jenisForm === 'pengeluaran' && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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

              {renderWalletSelector('pengeluaran')}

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

      {/* Modal Struk Sukses 1-Item Langsung */}
      {receipt && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
          onClick={() => setReceipt(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="m5 13 4 4L19 7" />
                </svg>
              </div>
              <h2 className="mt-3 text-lg font-extrabold text-slate-900">
                Transaksi Tercatat!
              </h2>
              <p className="text-xs text-slate-500">ID #{receipt.id} · {receipt.tgl}</p>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl bg-[#F3F6FA] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Kategori</span>
                <span className="font-bold text-slate-800">{receipt.kategori}</span>
              </div>
              {receipt.ket && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Produk / Ket</span>
                  <span className="font-bold text-slate-800">{receipt.ket}</span>
                </div>
              )}
              {receipt.nomor && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">
                    {receipt.stokUnitId || isSerialReceiptCategory(receipt.kategori, receipt.ket)
                      ? 'SN / IMEI'
                      : 'Nomor Tujuan'}
                  </span>
                  <span className="break-all text-right font-mono font-bold text-slate-800">
                    {receipt.nomor}
                  </span>
                </div>
              )}
              {receipt.stokUnitId && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Stok Fisik</span>
                  <span className="font-bold text-emerald-700">
                    Otomatis ditandai Terjual
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2">
                <span className="font-bold text-slate-700">Total</span>
                <span className="text-sm font-extrabold text-[#0059AD]">
                  {formatRupiah(receipt.harga)}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {receipt.jenis === 'penjualan' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleShareWa}
                    className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-700 active:scale-95"
                  >
                    Kirim Struk WA
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95"
                  >
                    Cetak Struk
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="rounded-xl bg-[#0059AD] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#004587] active:scale-95"
                >
                  Transaksi Lagi
                </button>
                <Link
                  href="/dashboard/transaksi"
                  className="rounded-xl bg-[#EEF4FB] px-4 py-2.5 text-center text-xs font-bold text-[#0059AD] transition hover:bg-[#dce8f7]"
                >
                  Lihat Riwayat
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Keranjang Nota, Hold Bill & Struk Gabungan */}
      <NotaCheckoutSheet
        cart={cart}
        onUpdateCartItemDompet={(clientId, newDompetId) =>
          setCart((prev) =>
            prev.map((it) =>
              it.clientId === clientId ? { ...it, dompetModalId: newDompetId } : it,
            ),
          )
        }
        onRemoveCartItem={(clientId) =>
          setCart((prev) => prev.filter((it) => it.clientId !== clientId))
        }
        onClearCart={() => {
          setCart([]);
          setActiveHoldBillId(null);
          setNamaPelanggan('');
        }}
        dompetList={dompetList}
        defaultDompetTerimaId={defaultDompetTerimaId}
        holdBills={initialHoldBills}
        activeHoldBillId={activeHoldBillId}
        namaPelanggan={namaPelanggan}
        onNamaPelangganChange={setNamaPelanggan}
        tgl={tgl}
        kiosNama={kiosNama}
        checkoutOpen={checkoutOpen}
        onSetCheckoutOpen={setCheckoutOpen}
        holdListOpen={holdListOpen}
        onSetHoldListOpen={setHoldListOpen}
        onResumeHoldBill={(bill) => {
          setCart(bill.items);
          setNamaPelanggan(bill.nama_pelanggan);
          setActiveHoldBillId(bill.id);
          setHoldListOpen(false);
          setCheckoutOpen(true);
        }}
        onHoldSaved={(msg) => showNotice(msg)}
      />

      <BarcodeScannerModal
        open={scannerOpen}
        title="Scan Barcode / SN"
        subtitle="Arahkan kamera ke barcode voucher atau kartu perdana"
        onDetected={(code) => {
          setNomor(code);
        }}
        onClose={() => setScannerOpen(false)}
      />
    </div>
  );
}
