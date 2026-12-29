'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Dompet } from '@/modules/dompet/types';
import type { HoldBill, NotaCartItem } from '@/modules/holdbill/types';
import {
  deleteHoldBillAction,
  saveHoldBillAction,
  type HoldBillActionResult,
} from '@/modules/holdbill/actions';
import {
  checkoutNotaAction,
  type NotaCheckoutResult,
} from '@/modules/transaksi/actions';
import { formatRupiah, formatTanggalWaktuWib } from '@/lib/format';
import {
  buildWhatsAppCombinedReceiptText,
  loadStrukSettings,
} from '@/lib/receipt';
import { isSerialReceiptCategory } from '@/modules/layanan/constants';

interface NotaCheckoutSheetProps {
  cart: NotaCartItem[];
  onUpdateCartItemDompet: (clientId: string, dompetModalId: number | null) => void;
  onRemoveCartItem: (clientId: string) => void;
  onClearCart: () => void;
  dompetList: Dompet[];
  defaultDompetTerimaId: number | null;
  holdBills: HoldBill[];
  activeHoldBillId: number | null;
  namaPelanggan: string;
  onNamaPelangganChange: (val: string) => void;
  tgl: string;
  kiosNama?: string | null;
  checkoutOpen: boolean;
  onSetCheckoutOpen: (open: boolean) => void;
  holdListOpen: boolean;
  onSetHoldListOpen: (open: boolean) => void;
  onResumeHoldBill: (bill: HoldBill) => void;
  onHoldSaved: (message: string) => void;
}

const initialCheckoutState: NotaCheckoutResult = {};
const initialHoldState: HoldBillActionResult = {};

export function NotaCheckoutSheet({
  cart,
  onUpdateCartItemDompet,
  onRemoveCartItem,
  onClearCart,
  dompetList,
  defaultDompetTerimaId,
  holdBills,
  activeHoldBillId,
  namaPelanggan,
  onNamaPelangganChange,
  tgl,
  kiosNama,
  checkoutOpen,
  onSetCheckoutOpen,
  holdListOpen,
  onSetHoldListOpen,
  onResumeHoldBill,
  onHoldSaved,
}: NotaCheckoutSheetProps) {
  const activeDompet = useMemo(
    () => dompetList.filter((d) => d.aktif),
    [dompetList],
  );
  const walletNameMap = useMemo(
    () => new Map(dompetList.map((d) => [d.id, d.nama])),
    [dompetList],
  );

  const [dompetTerimaId, setDompetTerimaId] = useState<number | null>(
    defaultDompetTerimaId,
  );
  const [uangDiterima, setUangDiterima] = useState('');
  const [holdCatatan, setHoldCatatan] = useState('');
  const [showHoldNameInput, setShowHoldNameInput] = useState(false);
  const [combinedReceipt, setCombinedReceipt] = useState<
    NotaCheckoutResult['nota'] | null
  >(null);
  const [deletingBillId, setDeletingBillId] = useState<number | null>(null);

  useEffect(() => {
    if (dompetTerimaId === null && defaultDompetTerimaId !== null) {
      setDompetTerimaId(defaultDompetTerimaId);
    }
  }, [dompetTerimaId, defaultDompetTerimaId]);

  const [checkoutState, checkoutAction, isCheckingOut] = useActionState(
    checkoutNotaAction,
    initialCheckoutState,
  );
  const [holdState, holdAction, isHolding] = useActionState(
    saveHoldBillAction,
    initialHoldState,
  );

  useEffect(() => {
    if (checkoutState.nota) {
      setCombinedReceipt(checkoutState.nota);
      onSetCheckoutOpen(false);
      onClearCart();
      setUangDiterima('');
      setHoldCatatan('');
      setShowHoldNameInput(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutState.nota]);

  useEffect(() => {
    if (holdState.success) {
      onHoldSaved(holdState.success);
      onSetCheckoutOpen(false);
      onClearCart();
      setUangDiterima('');
      setHoldCatatan('');
      setShowHoldNameInput(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdState]);

  const totalHarga = useMemo(
    () => cart.reduce((acc, item) => acc + item.harga, 0),
    [cart],
  );
  const totalModal = useMemo(
    () => cart.reduce((acc, item) => acc + item.modal, 0),
    [cart],
  );
  const totalLaba = totalHarga - totalModal;

  const modalPerWallet = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      const label = item.dompetModalId
        ? walletNameMap.get(item.dompetModalId) ?? `Dompet #${item.dompetModalId}`
        : 'Stok Fisik / Tanpa Dompet';
      map.set(label, (map.get(label) ?? 0) + item.modal);
    }
    return Array.from(map.entries());
  }, [cart, walletNameMap]);

  const uangDiterimaNum = uangDiterima === '' ? null : Number(uangDiterima);
  const kembalian =
    uangDiterimaNum !== null &&
    Number.isFinite(uangDiterimaNum) &&
    uangDiterimaNum >= totalHarga
      ? uangDiterimaNum - totalHarga
      : null;
  const kurangBayar =
    uangDiterimaNum !== null &&
    Number.isFinite(uangDiterimaNum) &&
    uangDiterimaNum < totalHarga
      ? totalHarga - uangDiterimaNum
      : 0;

  const quickCashOptions = useMemo(() => {
    const set = new Set<number>([totalHarga]);
    const steps = [50000, 100000, 200000, 500000, 1000000];
    for (const step of steps) {
      const rounded = Math.ceil(totalHarga / step) * step;
      if (rounded > totalHarga) set.add(rounded);
    }
    return Array.from(set).sort((a, b) => a - b).slice(0, 4);
  }, [totalHarga]);

  const handleShareCombinedWa = () => {
    if (!combinedReceipt) return;
    const struk = loadStrukSettings(kiosNama);
    const text = buildWhatsAppCombinedReceiptText({
      kiosNama: struk.headerName,
      alamat: struk.alamat,
      footer: struk.footer,
      tgl: combinedReceipt.tgl,
      kodeNota: combinedReceipt.kodeNota,
      namaPelanggan: combinedReceipt.namaPelanggan,
      dompetTerimaNama: combinedReceipt.dompetTerimaNama,
      items: combinedReceipt.items,
      totalHarga: combinedReceipt.totalHarga,
      uangDiterima: combinedReceipt.uangDiterima,
      kembalian: combinedReceipt.kembalian,
    });
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`,
      '_blank',
    );
  };

  return (
    <>
      {/* Floating Bottom Nota Bar saat cart berisi item */}
      {cart.length > 0 && !checkoutOpen && (
        <div className="fixed inset-x-0 bottom-3 z-40 px-4 print:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-2 rounded-2xl bg-[#0B1F3A] px-4 py-3 text-white shadow-xl">
            <button
              type="button"
              onClick={() => {
                setShowHoldNameInput(false);
                onSetCheckoutOpen(true);
              }}
              className="min-w-0 flex-1 text-left"
            >
              <p className="text-[11px] font-bold text-[#FFC107]">
                {cart.length} item dalam Nota
                {namaPelanggan ? ` · ${namaPelanggan}` : ''}
              </p>
              <p className="truncate text-sm font-extrabold tabular-nums">
                {formatRupiah(totalHarga)}
              </p>
            </button>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowHoldNameInput(true);
                  onSetCheckoutOpen(true);
                }}
                className="rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/25 active:scale-95"
              >
                Hold
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowHoldNameInput(false);
                  onSetCheckoutOpen(true);
                }}
                className="rounded-xl bg-[#FFC107] px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
              >
                Bayar ›
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Checkout & Edit Nota */}
      {checkoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4 print:hidden"
          onClick={() => onSetCheckoutOpen(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Nota Pelanggan ({cart.length} Item)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Laba nota: <strong className="text-emerald-600">{formatRupiah(totalLaba)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSetCheckoutOpen(false)}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600"
              >
                Tutup
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {(checkoutState.error || holdState.error) && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                >
                  {checkoutState.error || holdState.error}
                </div>
              )}

              {/* Nama Pelanggan */}
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Nama Pelanggan / Label Nota {showHoldNameInput ? '(Wajib untuk Hold)' : '(Opsional)'}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={namaPelanggan}
                  onChange={(e) => onNamaPelangganChange(e.target.value)}
                  placeholder="Mis. Bu Siti / Mas Budi"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-[#0059AD]"
                />
              </div>

              {/* Daftar Item dalam Nota */}
              <div className="space-y-2">
                {cart.map((item, idx) => (
                  <div
                    key={item.clientId}
                    className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900">
                          {idx + 1}. {item.ket || item.kategori}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {item.kategori}
                          {item.nomor ? ` · ${item.nomor}` : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs font-extrabold tabular-nums text-[#0059AD]">
                          {formatRupiah(item.harga)}
                        </p>
                        <button
                          type="button"
                          onClick={() => onRemoveCartItem(item.clientId)}
                          className="text-[10px] font-bold text-rose-500 hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                      <span className="text-[10px] font-semibold text-slate-500">
                        Modal {formatRupiah(item.modal)}
                      </span>
                      <select
                        value={item.dompetModalId ?? ''}
                        onChange={(e) =>
                          onUpdateCartItemDompet(
                            item.clientId,
                            e.target.value ? Number(e.target.value) : null,
                          )
                        }
                        aria-label={`Dompet modal untuk ${item.ket}`}
                        className="max-w-[200px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-700 outline-none focus:border-[#0059AD]"
                      >
                        <option value="">Stok Fisik / Tanpa Dompet</option>
                        {activeDompet.map((d) => (
                          <option key={d.id} value={d.id}>
                            Dari: {d.nama} ({formatRupiah(d.saldo)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              {/* Ringkasan Pemotongan Modal per Dompet */}
              <div className="rounded-xl bg-[#EEF4FB] p-3 text-[11px]">
                <p className="font-extrabold text-[#0059AD]">
                  Ringkasan Modal Keluar per Dompet:
                </p>
                <div className="mt-1.5 space-y-1">
                  {modalPerWallet.map(([label, amt]) => (
                    <div key={label} className="flex justify-between text-slate-700">
                      <span>{label}</span>
                      <span className="font-bold tabular-nums">-{formatRupiah(amt)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section Hold Bill Cepat */}
              {showHoldNameInput && (
                <form action={holdAction} className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-3">
                  <input type="hidden" name="hold_bill_id" value={activeHoldBillId ?? ''} />
                  <input type="hidden" name="nama_pelanggan" value={namaPelanggan} />
                  <input type="hidden" name="items_json" value={JSON.stringify(cart)} />
                  <p className="text-xs font-extrabold text-amber-900">
                    Tahan Nota (Hold Bill)
                  </p>
                  <input
                    type="text"
                    name="catatan"
                    maxLength={120}
                    value={holdCatatan}
                    onChange={(e) => setHoldCatatan(e.target.value)}
                    placeholder="Catatan singkat (mis. nunggu no. BPJS)"
                    className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setShowHoldNameInput(false)}
                      className="rounded-xl border border-amber-300 bg-white py-2 text-xs font-bold text-amber-900"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={isHolding || !namaPelanggan.trim()}
                      className="rounded-xl bg-[#FFC107] py-2 text-xs font-extrabold text-slate-900 disabled:opacity-50"
                    >
                      {isHolding ? 'Menyimpan...' : 'Simpan Hold Bill'}
                    </button>
                  </div>
                </form>
              )}

              {/* Pembayaran / Dompet Penerima */}
              {!showHoldNameInput && (
                <div className="space-y-3 border-t border-slate-100 pt-3">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold text-slate-700">
                      Uang Pelanggan Masuk ke Dompet
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {activeDompet.map((d) => {
                        const active = dompetTerimaId === d.id;
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => setDompetTerimaId(d.id)}
                            className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${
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
                        onClick={() => setDompetTerimaId(null)}
                        className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                          dompetTerimaId === null
                            ? 'bg-slate-700 text-white'
                            : 'border border-slate-200 bg-white text-slate-500'
                        }`}
                      >
                        Tidak Dicatat
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-700">
                      Uang Diterima (Opsional — Hitung Kembalian)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={uangDiterima}
                      onChange={(e) => setUangDiterima(e.target.value)}
                      placeholder={`Total ${totalHarga.toLocaleString('id-ID')}`}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-extrabold text-slate-900 outline-none focus:border-[#0059AD]"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {quickCashOptions.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setUangDiterima(String(amt))}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-200"
                        >
                          {amt === totalHarga ? 'Uang Pas' : formatRupiah(amt)}
                        </button>
                      ))}
                    </div>
                    {kembalian !== null && (
                      <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-700">
                        Kembalian: {formatRupiah(kembalian)}
                      </p>
                    )}
                    {kurangBayar > 0 && (
                      <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
                        Kurang bayar: {formatRupiah(kurangBayar)}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Checkout Modal */}
            {!showHoldNameInput && (
              <form
                action={checkoutAction}
                className="border-t border-slate-200 bg-white px-5 py-3.5"
              >
                <input type="hidden" name="tgl" value={tgl} />
                <input type="hidden" name="nama_pelanggan" value={namaPelanggan} />
                <input type="hidden" name="dompet_terima_id" value={dompetTerimaId ?? ''} />
                <input type="hidden" name="hold_bill_id" value={activeHoldBillId ?? ''} />
                <input type="hidden" name="uang_diterima" value={uangDiterima} />
                <input type="hidden" name="items_json" value={JSON.stringify(cart)} />

                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-500">Total Tagihan</span>
                  <span className="text-base font-extrabold tabular-nums text-[#0059AD]">
                    {formatRupiah(totalHarga)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHoldNameInput(true)}
                    className="rounded-xl border border-slate-200 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Tahan (Hold)
                  </button>
                  <button
                    type="submit"
                    disabled={isCheckingOut || cart.length === 0}
                    className="col-span-2 rounded-xl bg-[#0059AD] py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-[0.98] disabled:opacity-60"
                  >
                    {isCheckingOut
                      ? 'Menyimpan Nota...'
                      : 'Bayar & Cetak Struk'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal Daftar Hold Bill */}
      {holdListOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4 print:hidden"
          onClick={() => onSetHoldListOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Hold Bill Tersimpan ({holdBills.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Lanjutkan nota pelanggan yang sebelumnya ditahan
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSetHoldListOpen(false)}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600"
              >
                Tutup
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {holdBills.length === 0 ? (
                <div className="rounded-2xl bg-[#F8FAFC] p-6 text-center text-xs text-slate-500">
                  Belum ada nota yang ditahan. Tambahkan item dengan tombol <strong>+ Nota</strong> lalu klik <strong>Hold</strong>.
                </div>
              ) : (
                holdBills.map((bill) => {
                  const billTotal = bill.items.reduce((a, b) => a + Number(b.harga || 0), 0);
                  return (
                    <div
                      key={bill.id}
                      className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-slate-900">
                            {bill.nama_pelanggan}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {bill.items.length} item · {formatTanggalWaktuWib(bill.updated_at)}
                          </p>
                          {bill.catatan && (
                            <p className="mt-0.5 text-[11px] italic text-amber-800">
                              “{bill.catatan}”
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 text-sm font-extrabold tabular-nums text-[#0059AD]">
                          {formatRupiah(billTotal)}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onResumeHoldBill(bill)}
                          className="flex-1 rounded-xl bg-[#0059AD] py-2 text-xs font-extrabold text-white transition hover:bg-[#004587]"
                        >
                          Lanjutkan ke Kasir
                        </button>
                        <form
                          action={async () => {
                            setDeletingBillId(bill.id);
                            await deleteHoldBillAction(bill.id);
                            setDeletingBillId(null);
                          }}
                        >
                          <button
                            type="submit"
                            disabled={deletingBillId === bill.id}
                            className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-600 disabled:opacity-50"
                          >
                            Hapus
                          </button>
                        </form>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Struk Gabungan Sukses */}
      {combinedReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4 print:static print:bg-white"
          onClick={() => setCombinedReceipt(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl print:shadow-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 print:hidden">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="m5 13 4 4L19 7" />
                </svg>
              </div>
              <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                Struk Gabungan Lunas!
              </h2>
              <p className="text-xs font-mono font-bold text-slate-500">
                {combinedReceipt.kodeNota} · {combinedReceipt.tgl}
              </p>
              {combinedReceipt.namaPelanggan && (
                <p className="mt-0.5 text-xs font-bold text-[#0059AD]">
                  Pelanggan: {combinedReceipt.namaPelanggan}
                </p>
              )}
            </div>

            <div className="mt-4 flex-1 space-y-2 overflow-y-auto rounded-2xl bg-[#F3F6FA] p-4 text-xs">
              {combinedReceipt.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-2 border-b border-slate-200/70 pb-2 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800">
                      {idx + 1}. {item.ket || item.kategori}
                    </p>
                    {item.nomor && (
                      <p className="font-mono text-[10px] text-slate-500">
                        {isSerialReceiptCategory(item.kategori, item.ket) ? 'SN/IMEI' : 'Tujuan'}: {item.nomor}
                      </p>
                    )}
                    {item.dompetModalNama && (
                      <p className="text-[10px] text-slate-400">
                        Modal: {item.dompetModalNama}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-extrabold tabular-nums text-slate-900">
                    {formatRupiah(item.harga)}
                  </span>
                </div>
              ))}

              <div className="space-y-1 border-t border-slate-300 pt-2">
                <div className="flex justify-between">
                  <span className="font-bold text-slate-700">
                    TOTAL ({combinedReceipt.items.length} item)
                  </span>
                  <span className="text-sm font-extrabold tabular-nums text-[#0059AD]">
                    {formatRupiah(combinedReceipt.totalHarga)}
                  </span>
                </div>
                {combinedReceipt.dompetTerimaNama && (
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>Masuk ke Dompet</span>
                    <span className="font-bold">{combinedReceipt.dompetTerimaNama}</span>
                  </div>
                )}
                {combinedReceipt.uangDiterima != null && (
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>Diterima</span>
                    <span className="font-bold tabular-nums">
                      {formatRupiah(combinedReceipt.uangDiterima)}
                    </span>
                  </div>
                )}
                {combinedReceipt.kembalian != null && (
                  <div className="flex justify-between text-[11px] font-bold text-emerald-700">
                    <span>Kembalian</span>
                    <span className="tabular-nums">
                      {formatRupiah(combinedReceipt.kembalian)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-2 print:hidden">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleShareCombinedWa}
                  className="rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  Kirim Struk WA
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700"
                >
                  Cetak Struk
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCombinedReceipt(null)}
                  className="rounded-xl bg-[#0059AD] py-2.5 text-xs font-extrabold text-white"
                >
                  Transaksi Baru
                </button>
                <Link
                  href="/dashboard/transaksi"
                  className="rounded-xl bg-[#EEF4FB] py-2.5 text-center text-xs font-bold text-[#0059AD]"
                >
                  Lihat Riwayat
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
