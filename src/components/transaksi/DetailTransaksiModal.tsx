'use client';

import { useState } from 'react';
import type { Transaksi } from '@/modules/transaksi/types';
import { deleteTransaksiAction } from '@/modules/transaksi/actions';
import { formatRupiah, formatTanggalWaktuWib } from '@/lib/format';
import {
  buildWhatsAppCombinedReceiptText,
  buildWhatsAppReceiptText,
  loadStrukSettings,
} from '@/lib/receipt';
import { isSerialReceiptCategory } from '@/modules/layanan/constants';

interface DetailTransaksiModalProps {
  item: Transaksi;
  siblingItems?: Transaksi[];
  kiosNama?: string | null;
  onClose: () => void;
}

export function DetailTransaksiModal({
  item,
  siblingItems = [],
  kiosNama,
  onClose,
}: DetailTransaksiModalProps) {
  const [showPriceDetails, setShowPriceDetails] = useState(true);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isPenjualan = item.jenis === 'penjualan';
  const hasCombinedNota = Boolean(item.kode_nota && siblingItems.length > 1);
  const combinedTotal = hasCombinedNota
    ? siblingItems.reduce((sum, x) => sum + x.harga, 0)
    : item.harga;
  const isSerialItem = isSerialReceiptCategory(item.kategori, item.ket);
  const displayRef = item.nomor?.trim()
    ? item.nomor.trim()
    : `ZUNO-${String(item.id).padStart(6, '0')}`;
  const refLabel = item.nomor?.trim()
    ? isSerialItem
      ? 'SN / Barcode / IMEI'
      : item.kategori.toLowerCase().includes('token')
        ? 'No. Meter / Tujuan'
        : 'Serial / Nomor Tujuan'
    : 'ID Referensi';

  const tanggalWib = formatTanggalWaktuWib(item.created_at, item.tgl);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayRef);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard tidak tersedia
    }
  };

  const handleShare = async () => {
    const struk = loadStrukSettings(kiosNama);
    const text = hasCombinedNota
      ? buildWhatsAppCombinedReceiptText({
          kiosNama: struk.headerName,
          alamat: struk.alamat,
          footer: struk.footer,
          tgl: tanggalWib,
          kodeNota: item.kode_nota || `NK-${item.id}`,
          namaPelanggan: item.nama_pelanggan,
          dompetTerimaNama: item.dompet_terima_nama,
          items: siblingItems.map((s) => ({
            kategori: s.kategori,
            ket: s.ket || s.kategori,
            nomor: s.nomor,
            harga: s.harga,
          })),
          totalHarga: combinedTotal,
        })
      : buildWhatsAppReceiptText({
          kiosNama: struk.headerName,
          alamat: struk.alamat,
          footer: struk.footer,
          tgl: tanggalWib,
          kategori: item.kategori,
          produk: item.ket || item.kategori,
          nomor: item.nomor,
          harga: item.harga,
        });

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: hasCombinedNota
            ? `Struk Gabungan ${item.kode_nota}`
            : `Struk ${item.ket || item.kategori}`,
          text,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`,
      '_blank',
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F3F6FA] animate-zk-fade-in print:static print:bg-white"
      role="dialog"
      aria-modal="true"
      aria-label="Detail Transaksi"
    >
      {/* Top Bar Zuno Kios Blue */}
      <header className="shrink-0 bg-gradient-to-r from-[#0059AD] to-[#004D97] text-white print:hidden">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Kembali ke Riwayat"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white transition hover:bg-white/15 active:scale-90"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <h2 className="text-base font-extrabold tracking-tight">
              Detail Transaksi
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setConfirmDelete((v) => !v)}
            aria-label="Hapus Transaksi"
            title="Hapus Transaksi"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/90 transition hover:bg-white/15 active:scale-90"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h18" />
              <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
              <path d="M10 11v6M14 11v6" />
            </svg>
          </button>
        </div>
      </header>

      {/* Scrollable Receipt Container */}
      <div className="relative flex-1 overflow-y-auto pb-28 print:overflow-visible print:pb-0">
        {/* Blue backdrop strip behind top of receipt card */}
        <div className="h-28 bg-gradient-to-b from-[#004D97] to-[#0059AD] print:hidden" />

        <div className="mx-auto -mt-24 max-w-lg px-4 print:mt-0 print:px-0">
          {/* Delete Confirmation Strip */}
          {confirmDelete && (
            <div className="mb-3 rounded-2xl border border-rose-200 bg-white p-4 shadow-md animate-zk-fade-in print:hidden">
              <p className="text-xs font-extrabold text-slate-900">
                Hapus transaksi ini secara permanen?
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Data tidak bisa dikembalikan setelah dihapus.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  disabled={isDeleting}
                  className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 active:scale-95"
                >
                  Batal
                </button>
                <form
                  action={async () => {
                    setIsDeleting(true);
                    await deleteTransaksiAction(item.id);
                    onClose();
                  }}
                  className="flex-1"
                >
                  <button
                    type="submit"
                    disabled={isDeleting}
                    className="w-full rounded-xl bg-rose-600 py-2 text-xs font-extrabold text-white transition hover:bg-rose-700 active:scale-95 disabled:opacity-60"
                  >
                    {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Scalloped Top Edge + Receipt Card */}
          <div className="drop-shadow-[0_10px_25px_rgba(15,23,42,0.08)] print:drop-shadow-none">
            {/* Scalloped perforated top edge */}
            <div className="w-full overflow-hidden rounded-t-lg print:hidden">
              <svg
                viewBox="0 0 360 16"
                preserveAspectRatio="none"
                className="block h-3.5 w-full"
                aria-hidden="true"
              >
                <path
                  d="M0,16 L0,8 Q9,16 18,8 Q27,0 36,8 Q45,16 54,8 Q63,0 72,8 Q81,16 90,8 Q99,0 108,8 Q117,16 126,8 Q135,0 144,8 Q153,16 162,8 Q171,0 180,8 Q189,16 198,8 Q207,0 216,8 Q225,16 234,8 Q243,0 252,8 Q261,16 270,8 Q279,0 288,8 Q297,16 306,8 Q315,0 324,8 Q333,16 342,8 Q351,0 360,8 L360,16 Z"
                  fill="#ffffff"
                />
              </svg>
            </div>

            <div className="relative overflow-hidden rounded-b-3xl bg-white px-5 pb-6 pt-3 print:rounded-none print:px-2">
              {/* Subtle ZUNO KIOS diagonal watermark */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 select-none overflow-hidden"
              >
                <div className="-rotate-24 grid grid-cols-3 gap-x-6 gap-y-12 py-4 opacity-[0.045]">
                  {Array.from({ length: 18 }).map((_, idx) => (
                    <span
                      key={idx}
                      className="whitespace-nowrap text-sm font-black tracking-widest text-[#0059AD]"
                    >
                      ZUNO KIOS
                    </span>
                  ))}
                </div>
              </div>

              <div className="relative z-10">
                {/* Status Header */}
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                      isPenjualan
                        ? 'bg-emerald-50 text-emerald-600 ring-2 ring-emerald-200/80'
                        : 'bg-rose-50 text-rose-600 ring-2 ring-rose-200/80'
                    }`}
                  >
                    {isPenjualan ? (
                      <svg
                        className="h-6 w-6"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="m8.8 12.2 2.2 2.2 4.3-4.4" />
                      </svg>
                    ) : (
                      <svg
                        className="h-6 w-6"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M8 12h8" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-extrabold text-slate-900">
                      {isPenjualan ? 'Transaksi Berhasil' : 'Pengeluaran Tercatat'}
                    </h3>
                    <p className="truncate text-xs text-slate-500">
                      {item.kategori} {isPenjualan ? 'berhasil dicatat' : 'dicatat ke kas keluar'}
                    </p>
                  </div>
                </div>

                {/* Product / Transaction Title */}
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="text-[15px] font-extrabold leading-snug text-slate-900">
                    {item.ket || item.kategori}
                  </p>
                </div>

                {/* Serial Number / Nomor Tujuan Card */}
                <div className="mt-3.5 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">{refLabel}</p>
                  <p className="mt-1 break-all font-mono text-[15px] font-extrabold tracking-wide text-slate-900">
                    {displayRef}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`mt-2 inline-flex items-center gap-1.5 text-xs font-bold transition active:scale-95 print:hidden ${
                      copied ? 'text-emerald-600' : 'text-[#0059AD] hover:text-[#004587]'
                    }`}
                  >
                    {copied ? (
                      <>
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="m5 13 4 4L19 7" />
                        </svg>
                        Tersalin
                      </>
                    ) : (
                      <>
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="9" y="9" width="13" height="13" rx="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                        Salin
                      </>
                    )}
                  </button>
                </div>

                {/* Key-Value Metadata Rows */}
                <dl className="mt-3 divide-y divide-slate-100 text-xs">
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-slate-500">Tanggal</dt>
                    <dd className="text-right font-bold text-slate-900">{tanggalWib}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-slate-500">ID Trx</dt>
                    <dd className="text-right font-bold tabular-nums text-slate-900">
                      #{item.id}
                    </dd>
                  </div>
                  {item.kode_nota && (
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-slate-500">Kode Nota</dt>
                      <dd className="text-right font-mono font-bold text-[#0059AD]">
                        {item.kode_nota}
                      </dd>
                    </div>
                  )}
                  {item.nama_pelanggan && (
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-slate-500">Pelanggan</dt>
                      <dd className="text-right font-bold text-slate-900">
                        {item.nama_pelanggan}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-slate-500">Kategori</dt>
                    <dd className="text-right font-bold text-slate-900">{item.kategori}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-slate-500">Kios</dt>
                    <dd className="text-right font-bold text-slate-900">
                      {kiosNama || 'Zuno Kios'}
                    </dd>
                  </div>
                  {item.dompet_modal_nama && (
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-slate-500">
                        {isPenjualan ? 'Dompet Modal' : 'Dompet Keluar'}
                      </dt>
                      <dd className="text-right font-bold text-slate-900">
                        {item.dompet_modal_nama}
                      </dd>
                    </div>
                  )}
                  {isPenjualan && item.dompet_terima_nama && (
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-slate-500">Dompet Terima</dt>
                      <dd className="text-right font-bold text-emerald-700">
                        {item.dompet_terima_nama}
                      </dd>
                    </div>
                  )}
                  {item.nomor?.trim() && (
                    <div className="flex items-center justify-between gap-3 py-3">
                      <dt className="text-slate-500">No. Tujuan</dt>
                      <dd className="text-right font-bold tabular-nums text-slate-900">
                        {item.nomor}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3 py-3">
                    <dt className="text-slate-500">Status</dt>
                    <dd
                      className={`text-right font-extrabold ${
                        isPenjualan ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {isPenjualan ? 'Lunas' : 'Pengeluaran'}
                    </dd>
                  </div>
                </dl>

                {/* Ringkasan Item Lain dalam Nota Gabungan */}
                {hasCombinedNota && (
                  <div className="mt-3 rounded-2xl border border-[#0059AD]/20 bg-[#EEF4FB]/60 p-3.5 text-xs">
                    <p className="font-extrabold text-[#0059AD]">
                      Nota Gabungan ({siblingItems.length} Item)
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {siblingItems.map((sib, idx) => (
                        <div
                          key={sib.id}
                          className={`flex items-start justify-between gap-2 ${
                            sib.id === item.id ? 'font-extrabold text-slate-900' : 'text-slate-600'
                          }`}
                        >
                          <span className="truncate">
                            {idx + 1}. {sib.ket || sib.kategori}
                          </span>
                          <span className="shrink-0 tabular-nums">
                            {formatRupiah(sib.harga)}
                          </span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between border-t border-[#0059AD]/20 pt-1.5 font-extrabold text-[#0059AD]">
                        <span>Total Nota</span>
                        <span className="tabular-nums">{formatRupiah(combinedTotal)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Collapsible Rincian Harga */}
                <div className="border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowPriceDetails((v) => !v)}
                    className="flex w-full items-center justify-center gap-1.5 py-1 text-xs font-extrabold text-[#0059AD] transition hover:opacity-80 active:scale-[0.98] print:hidden"
                  >
                    <span>
                      {showPriceDetails
                        ? 'Sembunyikan Rincian Harga'
                        : 'Lihat Rincian Harga'}
                    </span>
                    <svg
                      className={`h-4 w-4 transition-transform duration-150 ${
                        showPriceDetails ? 'rotate-180' : ''
                      }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>

                  {showPriceDetails ? (
                    <div className="mt-2 space-y-2.5 border-t border-slate-100 pt-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">
                          {isPenjualan ? 'Harga Jual' : 'Nominal'}
                        </span>
                        <span className="text-sm font-extrabold tabular-nums text-slate-900">
                          {formatRupiah(item.harga)}
                        </span>
                      </div>
                      {isPenjualan && (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">Harga Modal</span>
                            <span className="font-bold tabular-nums text-slate-600">
                              {formatRupiah(item.modal)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between border-t border-dashed border-slate-200 pt-2">
                            <span className="font-bold text-slate-700">Laba Bersih</span>
                            <span className="font-extrabold tabular-nums text-emerald-600">
                              {formatRupiah(item.harga - item.modal)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                      <span className="font-semibold text-slate-600">Total</span>
                      <span className="text-sm font-extrabold tabular-nums text-slate-900">
                        {formatRupiah(item.harga)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Print-only footer */}
                <p className="mt-5 hidden border-t border-dashed border-slate-300 pt-3 text-center text-[11px] text-slate-500 print:block">
                  Terima kasih telah bertransaksi di {kiosNama || 'Zuno Kios'}!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fixed Bottom Action Bar (Cetak & Bagikan) */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] print:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#0059AD]/35 bg-white py-3 text-xs font-extrabold text-[#0059AD] transition hover:bg-[#EEF4FB] active:scale-[0.98]"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 9V2h12v7" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            Cetak
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0059AD] py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-[0.98]"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
            </svg>
            {hasCombinedNota ? `Bagikan Nota (${siblingItems.length})` : 'Bagikan'}
          </button>
        </div>
      </div>
    </div>
  );
}
