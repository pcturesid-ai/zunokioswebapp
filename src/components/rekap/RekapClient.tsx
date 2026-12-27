'use client';

import { useMemo, useState } from 'react';
import type { Transaksi } from '@/modules/transaksi/types';
import { formatRupiah, formatTanggalPanjang, todayIso } from '@/lib/format';
import { getLayananIcon } from '@/modules/layanan/constants';

interface RekapClientProps {
  transaksi: Transaksi[];
}

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function RekapClient({ transaksi }: RekapClientProps) {
  const today = todayIso();
  const [year, setYear] = useState(() => Number(today.slice(0, 4)));
  const [month, setMonth] = useState(() => Number(today.slice(5, 7)) - 1);
  const [selectedDay, setSelectedDay] = useState<string>(today);

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthLabel = new Date(Date.UTC(year, month, 1)).toLocaleDateString('id-ID', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    const d = new Date(Date.UTC(year, month + delta, 1));
    const nextY = d.getUTCFullYear();
    const nextM = d.getUTCMonth();
    setYear(nextY);
    setMonth(nextM);
    const nextPrefix = `${nextY}-${String(nextM + 1).padStart(2, '0')}`;
    setSelectedDay(today.startsWith(nextPrefix) ? today : `${nextPrefix}-01`);
  };

  const monthData = useMemo(() => {
    let omzet = 0;
    let modal = 0;
    let pengeluaran = 0;
    let jumlahPenjualan = 0;
    let jumlahPengeluaran = 0;
    const monthRows: Transaksi[] = [];

    const byDate = new Map<
      string,
      { omzet: number; laba: number; pengeluaran: number; items: Transaksi[] }
    >();
    const byKategori = new Map<
      string,
      { kategori: string; count: number; omzet: number; laba: number }
    >();

    for (const t of transaksi) {
      if (!t.tgl.startsWith(monthPrefix)) continue;
      monthRows.push(t);

      const dayBucket = byDate.get(t.tgl) ?? {
        omzet: 0,
        laba: 0,
        pengeluaran: 0,
        items: [],
      };
      dayBucket.items.push(t);

      if (t.jenis === 'penjualan') {
        const l = t.harga - t.modal;
        omzet += t.harga;
        modal += t.modal;
        jumlahPenjualan += 1;
        dayBucket.omzet += t.harga;
        dayBucket.laba += l;

        const katBucket = byKategori.get(t.kategori) ?? {
          kategori: t.kategori,
          count: 0,
          omzet: 0,
          laba: 0,
        };
        katBucket.count += 1;
        katBucket.omzet += t.harga;
        katBucket.laba += l;
        byKategori.set(t.kategori, katBucket);
      } else {
        pengeluaran += t.harga;
        jumlahPengeluaran += 1;
        dayBucket.pengeluaran += t.harga;
      }

      byDate.set(t.tgl, dayBucket);
    }

    const kategoriList = Array.from(byKategori.values()).sort((a, b) => b.omzet - a.omzet);

    return {
      omzet,
      modal,
      laba: omzet - modal,
      pengeluaran,
      jumlahPenjualan,
      jumlahPengeluaran,
      monthRows,
      byDate,
      kategoriList,
    };
  }, [transaksi, monthPrefix]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const totalDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const cells: ({ day: number; iso: string } | null)[] = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= totalDays; day++) {
      const iso = `${monthPrefix}-${String(day).padStart(2, '0')}`;
      cells.push({ day, iso });
    }
    return cells;
  }, [year, month, monthPrefix]);

  const selectedDayInfo = monthData.byDate.get(selectedDay);

  const handleExportCsv = () => {
    const header = ['ID', 'Tanggal', 'Jenis', 'Kategori', 'Produk/Ket', 'Nomor', 'Harga', 'Modal', 'Laba'];
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      header.join(','),
      ...monthData.monthRows.map((t) =>
        [
          t.id,
          t.tgl,
          t.jenis,
          escape(t.kategori),
          escape(t.ket || ''),
          escape(t.nomor || ''),
          t.harga,
          t.modal,
          t.jenis === 'penjualan' ? t.harga - t.modal : 0,
        ].join(','),
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-zunokios-${monthPrefix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pb-24">
      {/* Top Blue Header */}
      <div className="bg-gradient-to-br from-[#0059AD] via-[#004D97] to-[#003D7A] px-4 pb-16 pt-5 text-white md:rounded-3xl md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Rekap &amp; Laporan</h1>
            <p className="mt-0.5 text-xs text-blue-100">
              Ringkasan omzet, laba, dan kalender transaksi
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-white/15 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="rounded-lg px-2.5 py-1 hover:bg-white/20 active:scale-95"
              aria-label="Bulan sebelumnya"
            >
              ‹
            </button>
            <span className="min-w-[110px] text-center capitalize">{monthLabel}</span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="rounded-lg px-2.5 py-1 hover:bg-white/20 active:scale-95"
              aria-label="Bulan berikutnya"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* Floating Summary Card */}
      <div className="mx-4 -mt-11 space-y-4 md:mx-0">
        <div className="rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70">
          <div className="grid grid-cols-2 gap-3 pb-3.5">
            <div className="border-r border-slate-100 pr-2">
              <p className="text-xs font-medium text-slate-500">Omzet Penjualan</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-slate-900 sm:text-2xl">
                {formatRupiah(monthData.omzet)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {monthData.jumlahPenjualan} transaksi jual
              </p>
            </div>
            <div className="pl-2">
              <p className="text-xs font-medium text-slate-500">Laba Penjualan</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-emerald-600 sm:text-2xl">
                {formatRupiah(monthData.laba)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Modal {formatRupiah(monthData.modal)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
            <div>
              <p className="text-[11px] font-medium text-slate-500">
                Pengeluaran ({monthData.jumlahPengeluaran})
              </p>
              <p className="text-sm font-extrabold tabular-nums text-rose-600">
                {formatRupiah(monthData.pengeluaran)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">Arus Kas Bersih</p>
              <p className="text-sm font-extrabold tabular-nums text-[#0059AD]">
                {formatRupiah(monthData.laba - monthData.pengeluaran)}
              </p>
            </div>
          </div>

          <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={monthData.monthRows.length === 0}
              className="flex-1 rounded-xl bg-[#EEF4FB] px-3 py-2 text-xs font-bold text-[#0059AD] transition hover:bg-[#dce8f7] active:scale-95 disabled:opacity-50"
            >
              Unduh Excel / CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95"
            >
              Cetak
            </button>
          </div>
        </div>

        {/* Kalender Transaksi */}
        <div className="rounded-2xl bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Kalender Transaksi</h2>
            <span className="text-[11px] font-semibold text-slate-400">
              Ketuk tanggal untuk detail
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400">
            {HARI.map((h) => (
              <div key={h} className="py-1">
                {h}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const info = monthData.byDate.get(cell.iso);
              const isSelected = selectedDay === cell.iso;
              const isToday = cell.iso === today;
              const hasTx = Boolean(info && info.items.length > 0);

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDay(cell.iso)}
                  className={`flex h-10 flex-col items-center justify-center rounded-xl text-xs font-bold transition active:scale-90 ${
                    isSelected
                      ? 'bg-[#0059AD] text-white shadow-xs'
                      : isToday
                        ? 'border border-[#0059AD]/40 bg-[#EEF4FB] text-[#0059AD]'
                        : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{cell.day}</span>
                  {hasTx && (
                    <span
                      className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-[#FFC107]' : 'bg-emerald-500'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Detail Tanggal Terpilih */}
          <div className="mt-4 rounded-xl bg-[#F3F6FA] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-800">
                {formatTanggalPanjang(selectedDay)}
              </p>
              <span className="text-xs font-extrabold text-[#0059AD]">
                Omzet {formatRupiah(selectedDayInfo?.omzet ?? 0)}
              </span>
            </div>

            {!selectedDayInfo || selectedDayInfo.items.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">
                Tidak ada transaksi di tanggal ini.
              </p>
            ) : (
              <ul className="mt-2.5 divide-y divide-slate-200/70">
                {selectedDayInfo.items.map((t) => (
                  <li key={t.id} className="flex items-center justify-between py-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-800">
                        {t.ket || t.kategori}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {t.nomor ? `${t.nomor} · ` : ''}
                        {t.kategori}
                      </p>
                    </div>
                    <span
                      className={`font-extrabold tabular-nums ${
                        t.jenis === 'penjualan' ? 'text-slate-900' : 'text-rose-600'
                      }`}
                    >
                      {t.jenis === 'penjualan' ? '' : '-'}
                      {formatRupiah(t.harga)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Rekap Per Layanan */}
        <div className="rounded-2xl bg-white p-4 shadow-xs">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Rekap Per Layanan</h2>
          {monthData.kategoriList.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">
              Belum ada penjualan di bulan {monthLabel}.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {monthData.kategoriList.map((k) => {
                const icon = getLayananIcon(k.kategori);
                return (
                  <li key={k.kategori} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {icon && (
                        <img
                          src={icon}
                          alt=""
                          className="h-8 w-8 rounded-full bg-[#EEF4FB] p-1.5 object-contain"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-800">
                          {k.kategori}
                        </p>
                        <p className="text-[11px] text-slate-400">{k.count} transaksi</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-extrabold tabular-nums text-slate-900">
                        {formatRupiah(k.omzet)}
                      </p>
                      <p className="text-[11px] font-semibold tabular-nums text-emerald-600">
                        Laba {formatRupiah(k.laba)}
                      </p>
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
