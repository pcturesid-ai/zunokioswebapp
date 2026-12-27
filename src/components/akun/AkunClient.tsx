'use client';

import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  logoutAction,
  updateKiosNameAction,
  type AuthActionState,
} from '@/modules/auth/actions';
import {
  DEFAULT_STRUK_SETTINGS,
  loadStrukSettings,
  saveStrukSettings,
  type StrukSettings,
} from '@/lib/receipt';

interface AkunClientProps {
  kiosId: string | null;
  kiosNama: string | null;
  email: string | undefined;
  role: 'owner' | 'kasir' | null;
  totalTransaksi: number;
  totalProduk: number;
}

const initialState: AuthActionState = {};

export function AkunClient({
  kiosId,
  kiosNama,
  email,
  role,
  totalTransaksi,
  totalProduk,
}: AkunClientProps) {
  const [openSection, setOpenSection] = useState<'kios' | 'billing' | 'struk' | null>(null);
  const [state, formAction, isPending] = useActionState(updateKiosNameAction, initialState);

  const [struk, setStruk] = useState<StrukSettings>(() => ({
    ...DEFAULT_STRUK_SETTINGS,
    headerName: kiosNama || DEFAULT_STRUK_SETTINGS.headerName,
  }));
  const [strukSaved, setStrukSaved] = useState(false);

  useEffect(() => {
    setStruk(loadStrukSettings(kiosNama));
  }, [kiosNama]);

  const displayName = kiosNama ?? 'Konter Saya';
  const initialLetter = displayName.slice(0, 1).toUpperCase();
  const handleText = email ? `@${email.split('@')[0]}` : '@zunokios';

  const handleSaveStruk = (e: React.FormEvent) => {
    e.preventDefault();
    saveStrukSettings(struk);
    setStrukSaved(true);
    setTimeout(() => setStrukSaved(false), 2500);
  };

  const handleRenewWhatsApp = () => {
    const msg = [
      'Halo Admin Zuno Kios, saya ingin perpanjang langganan (Rp 35.000/bulan):',
      `Nama Kios : ${displayName}`,
      `Email     : ${email ?? '-'}`,
      `ID Kios   : ${kiosId ?? 'Belum dibuat'}`,
    ].join('\n');
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="pb-24">
      {/* Top Blue Header */}
      <div className="bg-gradient-to-br from-[#0059AD] via-[#004D97] to-[#003D7A] px-4 pb-16 pt-6 text-white md:rounded-3xl md:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-white/80 bg-white text-xl font-extrabold text-[#0059AD] shadow-sm">
              {initialLetter}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-lg font-extrabold">{displayName}</h1>
                {role && (
                  <span className="rounded-full bg-[#FFC107] px-2 py-0.5 text-[10px] font-extrabold uppercase text-slate-900">
                    {role}
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-blue-100">{handleText}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpenSection((s) => (s === 'kios' ? null : 'kios'))}
            aria-label="Ubah Nama Konter"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 active:scale-95"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>
        </div>
      </div>

      <div className="mx-4 -mt-11 space-y-5 md:mx-0">
        {/* Floating Summary Card */}
        <div className="rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Status Langganan</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">Trial 14 Hari</p>
            </div>
            <button
              type="button"
              onClick={() => setOpenSection((s) => (s === 'billing' ? null : 'billing'))}
              className="rounded-xl bg-[#0059AD] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#004587] active:scale-95"
            >
              Perpanjang
            </button>
          </div>

          <div className="grid grid-cols-2 pt-3 text-center">
            <div className="border-r border-slate-100">
              <p className="text-xs font-medium text-slate-500">Total Transaksi</p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900">
                {totalTransaksi}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Produk</p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900">
                {totalProduk}
              </p>
            </div>
          </div>
        </div>

        {/* Soft Amber Reminder jika belum ada kios */}
        {!kiosId && (
          <button
            type="button"
            onClick={() => setOpenSection('kios')}
            className="flex w-full items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-left active:scale-[0.99]"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-amber-400 text-xs font-bold text-amber-700">
              i
            </span>
            <p className="text-xs font-medium text-amber-900">
              Lengkapi profil kontermu: ketuk <strong>Ubah Nama Konter</strong> untuk
              mengatur nama kios.
            </p>
          </button>
        )}

        {/* Inline Panel Ubah Nama Konter */}
        {openSection === 'kios' && (
          <div className="rounded-2xl border border-[#0059AD]/20 bg-white p-4 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              {kiosId ? 'Ubah Nama Konter' : 'Buat Nama Konter'}
            </h2>
            <form action={formAction} className="mt-3 space-y-3">
              <input type="hidden" name="kiosId" value={kiosId ?? ''} />
              {state.error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                  {state.error}
                </p>
              )}
              {state.success && (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  {state.success}
                </p>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  name="namaKios"
                  defaultValue={kiosNama ?? ''}
                  required
                  maxLength={80}
                  placeholder="Nama konter / kios"
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-[#0059AD]"
                />
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-[#0059AD] px-4 py-2 text-xs font-bold text-white hover:bg-[#004587] disabled:opacity-60"
                >
                  {isPending ? 'Simpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Inline Panel Pengaturan Struk */}
        {openSection === 'struk' && (
          <div className="rounded-2xl border border-[#0059AD]/20 bg-white p-4 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">Pengaturan Struk</h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Dipakai otomatis saat mengirim struk WhatsApp atau cetak.
            </p>
            <form onSubmit={handleSaveStruk} className="mt-3 space-y-2.5">
              {strukSaved && (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  ✓ Pengaturan struk tersimpan!
                </p>
              )}
              <input
                type="text"
                value={struk.headerName}
                onChange={(e) => setStruk((s) => ({ ...s, headerName: e.target.value }))}
                placeholder="Nama Konter di Struk"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
              />
              <input
                type="text"
                value={struk.alamat}
                onChange={(e) => setStruk((s) => ({ ...s, alamat: e.target.value }))}
                placeholder="Alamat / No. WhatsApp Konter (opsional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0059AD]"
              />
              <input
                type="text"
                value={struk.footer}
                onChange={(e) => setStruk((s) => ({ ...s, footer: e.target.value }))}
                placeholder="Catatan kaki struk"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0059AD]"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#0059AD] py-2 text-xs font-extrabold text-white hover:bg-[#004587]"
              >
                Simpan Pengaturan Struk
              </button>
            </form>
          </div>
        )}

        {/* Inline Panel Paket Langganan + Perpanjang WhatsApp */}
        {openSection === 'billing' && (
          <div className="rounded-2xl border-2 border-[#0059AD] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <span className="rounded-full bg-[#FFC107] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-900">
                  All-in-One
                </span>
                <h2 className="mt-1.5 text-base font-extrabold text-slate-900">
                  Zuno Kios Full Access
                </h2>
              </div>
              <div className="text-right">
                <span className="text-xl font-extrabold text-[#0059AD]">Rp 35.000</span>
                <span className="text-xs text-slate-500">/bulan</span>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
              <li>✓ Semua fitur pembukuan &amp; kasir terbuka</li>
              <li>✓ Katalog produk &amp; varian tanpa batas</li>
              <li>✓ Struk WhatsApp/PDF, kalender &amp; ekspor CSV</li>
            </ul>
            <button
              type="button"
              onClick={handleRenewWhatsApp}
              className="mt-4 w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.98]"
            >
              Perpanjang via WhatsApp
            </button>
          </div>
        )}

        {/* Section: Toko & Profil */}
        <div>
          <h2 className="mb-2.5 px-1 text-sm font-bold text-slate-800">Toko &amp; Profil</h2>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setOpenSection((s) => (s === 'kios' ? null : 'kios'))}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50 active:scale-[0.99] active:bg-slate-100"
            >
              <div className="flex items-center gap-3.5">
                <span className="text-[#0059AD]">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">Ubah Nama Konter</p>
                  <p className="text-xs text-slate-500">
                    {kiosNama ? `Saat ini: ${kiosNama}` : 'Atur nama konter Anda'}
                  </p>
                </div>
              </div>
              <span className="text-slate-400">›</span>
            </button>

            <Link
              href="/dashboard/produk"
              className="flex items-center justify-between px-4 py-3.5 transition hover:bg-slate-50 active:scale-[0.99] active:bg-slate-100"
            >
              <div className="flex items-center gap-3.5">
                <span className="text-[#0059AD]">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="3" width="7" height="7" rx="1.5" />
                    <rect x="3" y="14" width="7" height="7" rx="1.5" />
                    <rect x="14" y="14" width="7" height="7" rx="1.5" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">Katalog Produk &amp; Varian</p>
                  <p className="text-xs text-slate-500">Atur produk, harga jual &amp; modal ({totalProduk} item)</p>
                </div>
              </div>
              <span className="text-slate-400">›</span>
            </Link>

            <Link
              href="/dashboard/layanan"
              className="flex items-center justify-between px-4 py-3.5 transition hover:bg-slate-50 active:scale-[0.99] active:bg-slate-100"
            >
              <div className="flex items-center gap-3.5">
                <span className="text-[#0059AD]">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">Layanan &amp; Prefix Operator</p>
                  <p className="text-xs text-slate-500">Atur daftar layanan dan prefix nomor HP</p>
                </div>
              </div>
              <span className="text-slate-400">›</span>
            </Link>

            <Link
              href="/dashboard/tarif-transfer"
              className="flex items-center justify-between px-4 py-3.5 transition hover:bg-slate-50 active:scale-[0.99] active:bg-slate-100"
            >
              <div className="flex items-center gap-3.5">
                <span className="text-[#0059AD]">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M3 10h18M5 6l7-3 7 3M4 10v8M10 10v8M14 10v8M20 10v8M2 18h20" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">Tarif Transfer Bank</p>
                  <p className="text-xs text-slate-500">Atur biaya admin &amp; modal per nominal transfer</p>
                </div>
              </div>
              <span className="text-slate-400">›</span>
            </Link>

            <button
              type="button"
              onClick={() => setOpenSection((s) => (s === 'struk' ? null : 'struk'))}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50 active:scale-[0.99] active:bg-slate-100"
            >
              <div className="flex items-center gap-3.5">
                <span className="text-[#0059AD]">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 1V2l-1 1-3-2-3 2-3-2-3 2-3-2Z" />
                    <path d="M8 8h8M8 12h8" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">Pengaturan Struk</p>
                  <p className="text-xs text-slate-500">Nama konter, alamat &amp; catatan footer struk</p>
                </div>
              </div>
              <span className="text-slate-400">›</span>
            </button>

            <button
              type="button"
              onClick={() => setOpenSection((s) => (s === 'billing' ? null : 'billing'))}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50 active:scale-[0.99] active:bg-slate-100"
            >
              <div className="flex items-center gap-3.5">
                <span className="text-[#0059AD]">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">Paket Langganan</p>
                  <p className="text-xs text-slate-500">Rp 35.000/bulan · Perpanjang via WhatsApp</p>
                </div>
              </div>
              <span className="text-slate-400">›</span>
            </button>
          </div>
        </div>

        {/* Section: Aktivitas & Akun */}
        <div>
          <h2 className="mb-2.5 px-1 text-sm font-bold text-slate-800">Aktivitas &amp; Akun</h2>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-xs">
            <Link
              href="/dashboard/rekap"
              className="flex items-center justify-between px-4 py-3.5 transition hover:bg-slate-50 active:scale-[0.99] active:bg-slate-100"
            >
              <div className="flex items-center gap-3.5">
                <span className="text-[#0059AD]">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <path d="M16 2v4M8 2v4M3 10h18" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">Rekap &amp; Ekspor Laporan</p>
                  <p className="text-xs text-slate-500">Kalender transaksi &amp; unduh CSV Excel</p>
                </div>
              </div>
              <span className="text-slate-400">›</span>
            </Link>

            <form action={logoutAction}>
              <button
                type="submit"
                className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-rose-50/50 active:bg-rose-50"
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-rose-600">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" x2="9" y1="12" y2="12" />
                    </svg>
                  </span>
                  <div>
                    <p className="text-sm font-bold text-rose-600">Keluar Akun</p>
                    <p className="text-xs text-slate-500">{email}</p>
                  </div>
                </div>
                <span className="text-rose-400">›</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
