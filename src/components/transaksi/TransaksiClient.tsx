'use client';

import { useMemo, useRef, useState } from 'react';
import type { Transaksi } from '@/modules/transaksi/types';
import { formatJamWib, formatRupiah, formatTanggalPanjang } from '@/lib/format';
import { DetailTransaksiModal } from './DetailTransaksiModal';

interface TransaksiClientProps {
  initialData: Transaksi[];
  kiosNama?: string | null;
}

export function TransaksiClient({ initialData, kiosNama }: TransaksiClientProps) {
  const [filterJenis, setFilterJenis] = useState<'semua' | 'penjualan' | 'pengeluaran'>('semua');
  const [searchOpen, setSearchOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<Transaksi | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { groupedHistory, totalFiltered, labaFiltered } = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    const filtered = initialData.filter((t) => {
      if (filterJenis !== 'semua' && t.jenis !== filterJenis) return false;
      if (!q) return true;
      return (
        t.kategori.toLowerCase().includes(q) ||
        t.ket.toLowerCase().includes(q) ||
        (t.nomor ?? '').toLowerCase().includes(q) ||
        String(t.id).includes(q)
      );
    });

    let total = 0;
    let laba = 0;
    const groups = new Map<string, Transaksi[]>();
    for (const item of filtered) {
      if (item.jenis === 'penjualan') {
        total += item.harga;
        laba += item.harga - item.modal;
      } else {
        total -= item.harga;
      }
      const existing = groups.get(item.tgl);
      if (existing) {
        existing.push(item);
      } else {
        groups.set(item.tgl, [item]);
      }
    }

    return {
      totalFiltered: total,
      labaFiltered: laba,
      groupedHistory: Array.from(groups.entries()).map(([tgl, items]) => ({
        tgl,
        heading: formatTanggalPanjang(tgl),
        items,
      })),
    };
  }, [initialData, filterJenis, historyQuery]);

  const toggleSearch = () => {
    if (searchOpen) {
      setHistoryQuery('');
      setSearchOpen(false);
    } else {
      setSearchOpen(true);
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  };

  return (
    <div className="pb-24 print:pb-0">
      <div className={selectedItem ? 'print:hidden' : ''}>
        {/* Curved Blue Header with Subtle Pattern */}
        <div className="relative overflow-hidden rounded-b-[28px] bg-gradient-to-br from-[#0059AD] via-[#004D97] to-[#003D7A] px-4 pb-5 pt-5 text-white shadow-sm md:rounded-3xl md:px-6">
          {/* Subtle decorative geometric pattern */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.09]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="zk-riwayat-motif"
                width="48"
                height="48"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="24" cy="24" r="16" fill="none" stroke="white" strokeWidth="1.5" />
                <circle cx="0" cy="0" r="16" fill="none" stroke="white" strokeWidth="1.5" />
                <circle cx="48" cy="0" r="16" fill="none" stroke="white" strokeWidth="1.5" />
                <circle cx="0" cy="48" r="16" fill="none" stroke="white" strokeWidth="1.5" />
                <circle cx="48" cy="48" r="16" fill="none" stroke="white" strokeWidth="1.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#zk-riwayat-motif)" />
          </svg>

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-xl font-extrabold tracking-tight">Riwayat Transaksi</h1>
              <button
                type="button"
                onClick={toggleSearch}
                aria-label={searchOpen ? 'Tutup pencarian' : 'Cari transaksi'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:bg-white/15 active:scale-90"
              >
                {searchOpen ? (
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                ) : (
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <circle cx="11" cy="11" r="7.5" />
                    <path d="m20.5 20.5-4-4" />
                  </svg>
                )}
              </button>
            </div>

            {searchOpen && (
              <div className="mt-3 flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-slate-800 shadow-sm animate-zk-fade-in">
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
                  ref={searchInputRef}
                  type="search"
                  value={historyQuery}
                  onChange={(e) => setHistoryQuery(e.target.value)}
                  placeholder="Cari nomor tujuan, produk, atau #ID..."
                  className="w-full bg-transparent text-xs font-medium text-slate-800 outline-none placeholder:text-slate-400"
                />
                {historyQuery && (
                  <button
                    type="button"
                    onClick={() => setHistoryQuery('')}
                    className="text-xs font-bold text-slate-400 hover:text-slate-600"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}

            {/* Filter Pills */}
            <div className="mt-4 flex gap-2 overflow-x-auto pb-0.5">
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
                    className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-extrabold tracking-wide transition active:scale-95 ${
                      active
                        ? 'bg-white text-[#0059AD] shadow-xs'
                        : 'text-white/90 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Date-Grouped List */}
        <div className="mx-4 mt-4 space-y-4 md:mx-0">
          {historyQuery.trim() && (
            <div className="flex items-center justify-between rounded-2xl bg-[#EEF4FB] px-4 py-2 text-xs">
              <span className="font-semibold text-slate-600">
                Hasil pencarian ({filterJenis === 'pengeluaran' ? 'Keluar' : 'Total'})
              </span>
              <div className="text-right">
                <span className="font-extrabold tabular-nums text-[#0059AD]">
                  {formatRupiah(Math.abs(totalFiltered))}
                </span>
                {filterJenis !== 'pengeluaran' && (
                  <span className="ml-2 font-bold tabular-nums text-emerald-700">
                    (Laba {formatRupiah(labaFiltered)})
                  </span>
                )}
              </div>
            </div>
          )}

          {groupedHistory.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center shadow-xs">
              <p className="text-sm font-bold text-slate-700">
                {historyQuery ? 'Transaksi tidak ditemukan' : 'Belum ada transaksi'}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {historyQuery
                  ? 'Coba kata kunci lain atau hapus filter pencarian.'
                  : 'Transaksi yang dicatat dari Beranda akan muncul di sini.'}
              </p>
            </div>
          ) : (
            groupedHistory.map((group) => (
              <div key={group.tgl} className="space-y-2">
                <h2 className="px-1 text-[13px] font-bold text-slate-700">
                  {group.heading}
                </h2>

                <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                  {group.items.map((t) => {
                    const isPenjualan = t.jenis === 'penjualan';
                        const jamCompact = formatJamWib(t.created_at)?.replace(' WIB', '') ?? '';
                    const subTitle = t.nomor?.trim() ? t.nomor.trim() : t.kategori;
                    const metaParts = [
                      jamCompact,
                      t.nomor?.trim() ? t.kategori : null,
                      t.kode_nota ? t.kode_nota : `#${t.id}`,
                      t.nama_pelanggan ? t.nama_pelanggan : null,
                    ].filter(Boolean);
                    const walletParts = [
                      t.dompet_modal_nama ? `Modal: ${t.dompet_modal_nama}` : null,
                      t.dompet_terima_nama ? `Ke: ${t.dompet_terima_nama}` : null,
                    ].filter(Boolean);

                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedItem(t)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 active:bg-slate-100"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                              isPenjualan
                                ? 'bg-emerald-50 text-emerald-500'
                                : 'bg-rose-50 text-rose-500'
                            }`}
                          >
                            {isPenjualan ? (
                              <svg
                                className="h-5 w-5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <circle cx="12" cy="12" r="9" />
                                <path d="m9 12 2 2 4-4" />
                              </svg>
                            ) : (
                              <svg
                                className="h-5 w-5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.1"
                                strokeLinecap="round"
                              >
                                <circle cx="12" cy="12" r="9" />
                                <path d="M8 12h8" />
                              </svg>
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-extrabold text-slate-900">
                              {t.ket || t.kategori}
                            </p>
                            <p className="truncate text-[13px] font-medium text-slate-500">
                              {subTitle}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-slate-400">
                              {metaParts.join(' • ')}
                            </p>
                            {walletParts.length > 0 && (
                              <p className="mt-0.5 truncate text-[10px] font-semibold text-[#0059AD]/80">
                                {walletParts.join(' → ')}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-[14px] font-extrabold tabular-nums text-slate-900">
                            {isPenjualan ? '' : '-'}
                            {t.harga.toLocaleString('id-ID')}
                          </p>
                          <span
                            className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                              isPenjualan
                                ? 'bg-emerald-50 text-emerald-600'
                                : 'bg-rose-50 text-rose-600'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isPenjualan ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            {isPenjualan ? 'SUKSES' : 'KELUAR'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Full-Screen Detail Transaksi / Struk */}
      {selectedItem && (
        <DetailTransaksiModal
          item={selectedItem}
          siblingItems={
            selectedItem.kode_nota
              ? initialData.filter((x) => x.kode_nota === selectedItem.kode_nota)
              : []
          }
          kiosNama={kiosNama}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </div>
  );
}
