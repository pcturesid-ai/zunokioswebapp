'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Transaksi } from '@/modules/transaksi/types';
import { deleteTransaksiAction } from '@/modules/transaksi/actions';
import { todayIso } from '@/lib/format';

interface TransaksiClientProps {
  initialData: Transaksi[];
}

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

export function TransaksiClient({ initialData }: TransaksiClientProps) {
  const [filterJenis, setFilterJenis] = useState<'semua' | 'penjualan' | 'pengeluaran'>('semua');
  const [historyQuery, setHistoryQuery] = useState('');

  const today = todayIso();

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

  return (
    <div className="pb-24">
      {/* Top Blue Header */}
      <div className="bg-gradient-to-br from-[#0059AD] to-[#004182] px-4 pb-6 pt-5 text-white md:rounded-3xl md:px-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Transaksi</h1>
            <p className="mt-0.5 text-xs text-blue-100">Riwayat semua transaksi Anda</p>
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
              Ketuk layanan di Beranda atau tombol + Catat di atas untuk mencatat transaksi.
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
