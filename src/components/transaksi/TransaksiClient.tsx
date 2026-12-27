'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Transaksi } from '@/modules/transaksi/types';
import { deleteTransaksiAction } from '@/modules/transaksi/actions';
import { formatRupiah, formatTanggalPanjang, todayIso } from '@/lib/format';
import { buildWhatsAppReceiptText, loadStrukSettings } from '@/lib/receipt';

interface TransaksiClientProps {
  initialData: Transaksi[];
  kiosNama?: string | null;
}

function formatDateHeading(isoDate: string, today: string): string {
  if (isoDate === today) return 'Hari Ini';
  const [y, m, d] = today.split('-').map(Number);
  const yesterdayDt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) - 1));
  const yesterdayIso = `${yesterdayDt.getUTCFullYear()}-${String(
    yesterdayDt.getUTCMonth() + 1,
  ).padStart(2, '0')}-${String(yesterdayDt.getUTCDate()).padStart(2, '0')}`;
  if (isoDate === yesterdayIso) return 'Kemarin';
  return formatTanggalPanjang(isoDate);
}

export function TransaksiClient({ initialData, kiosNama }: TransaksiClientProps) {
  const [filterJenis, setFilterJenis] = useState<'semua' | 'penjualan' | 'pengeluaran'>('semua');
  const [historyQuery, setHistoryQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<Transaksi | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const today = todayIso();

  const { groupedHistory, totalFiltered, labaFiltered } = useMemo(() => {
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
        heading: formatDateHeading(tgl, today),
        items,
      })),
    };
  }, [initialData, filterJenis, historyQuery, today]);

  const handleShareWa = (t: Transaksi) => {
    const struk = loadStrukSettings(kiosNama);
    const text = buildWhatsAppReceiptText({
      kiosNama: struk.headerName,
      alamat: struk.alamat,
      footer: struk.footer,
      tgl: t.tgl,
      kategori: t.kategori,
      produk: t.ket || t.kategori,
      nomor: t.nomor,
      harga: t.harga,
    });
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="pb-24">
      {/* Top Blue Header */}
      <div className="bg-gradient-to-br from-[#0059AD] via-[#004D97] to-[#003D7A] px-4 pb-6 pt-5 text-white md:rounded-3xl md:px-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Riwayat Transaksi</h1>
            <p className="mt-0.5 text-xs text-blue-100">
              Ketuk transaksi untuk lihat struk atau hapus
            </p>
          </div>
          <Link
            href="/dashboard/kasir"
            className="rounded-xl bg-[#FFC107] px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
          >
            + Catat
          </Link>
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
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold tracking-wide transition active:scale-95 ${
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

      {/* Search, Summary & Date-Grouped List */}
      <div className="mx-4 mt-4 space-y-4 md:mx-0">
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
            placeholder="Cari nomor, layanan, atau produk..."
            className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />
        </div>

        {/* Ringkasan Filter */}
        {initialData.length > 0 && (
          <div className="flex items-center justify-between rounded-2xl bg-[#EEF4FB] px-4 py-2.5 text-xs">
            <span className="font-semibold text-slate-600">
              {filterJenis === 'pengeluaran' ? 'Total Keluar' : 'Total Nominal'}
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
            <p className="text-sm font-bold text-slate-700">Belum ada transaksi</p>
            <p className="mt-1 text-xs text-slate-400">
              Ketuk layanan di Beranda atau tombol + Catat di atas untuk mencatat transaksi.
            </p>
          </div>
        ) : (
          groupedHistory.map((group) => (
            <div key={group.tgl} className="space-y-2">
              <h2 className="px-1 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {group.heading}
              </h2>

              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-xs">
                {group.items.map((t) => {
                  const isPenjualan = t.jenis === 'penjualan';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedItem(t);
                        setConfirmDelete(false);
                      }}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 active:bg-slate-100"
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
                        <p className="text-sm font-extrabold tabular-nums text-slate-900">
                          {isPenjualan ? '' : '-'}
                          {t.harga.toLocaleString('id-ID')}
                        </p>
                        <span
                          className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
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
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Detail & Struk Transaksi (aman saat hapus) */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[1px] sm:items-center sm:p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                    selectedItem.jenis === 'penjualan'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {selectedItem.jenis === 'penjualan' ? 'Penjualan · Lunas' : 'Pengeluaran'}
                </span>
                <h3 className="mt-1.5 text-base font-extrabold text-slate-900">
                  {selectedItem.ket || selectedItem.kategori}
                </h3>
                <p className="text-xs text-slate-400">
                  #{selectedItem.id} · {formatTanggalPanjang(selectedItem.tgl)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600"
              >
                ×
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl bg-[#F3F6FA] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Kategori</span>
                <span className="font-bold text-slate-800">{selectedItem.kategori}</span>
              </div>
              {selectedItem.nomor && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Nomor Tujuan</span>
                  <span className="font-bold text-slate-800">{selectedItem.nomor}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {selectedItem.jenis === 'penjualan' ? 'Harga Jual' : 'Nominal'}
                </span>
                <span className="font-extrabold text-slate-900">
                  {formatRupiah(selectedItem.harga)}
                </span>
              </div>
              {selectedItem.jenis === 'penjualan' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Modal</span>
                    <span className="font-bold text-slate-600">
                      {formatRupiah(selectedItem.modal)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2">
                    <span className="font-bold text-slate-700">Laba Bersih</span>
                    <span className="font-extrabold text-emerald-600">
                      {formatRupiah(selectedItem.harga - selectedItem.modal)}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="mt-5 space-y-2.5">
              {selectedItem.jenis === 'penjualan' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleShareWa(selectedItem)}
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

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-100"
                >
                  Hapus Transaksi
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600"
                  >
                    Batal
                  </button>
                  <form
                    action={async () => {
                      await deleteTransaksiAction(selectedItem.id);
                      setSelectedItem(null);
                    }}
                    className="flex-1"
                  >
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-extrabold text-white hover:bg-rose-700"
                    >
                      Ya, Hapus Permanen
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
