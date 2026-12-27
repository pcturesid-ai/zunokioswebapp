'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { LayananItem, OperatorItem } from '@/modules/layanan/queries';
import {
  addLayananAction,
  addOperatorAction,
  deleteLayananAction,
  deleteOperatorAction,
  seedLayananStandarAction,
  seedOperatorStandarAction,
  updateOperatorPrefixAction,
} from '@/modules/layanan/actions';
import { getLayananIcon } from '@/modules/layanan/constants';

interface LayananClientProps {
  layanan: LayananItem[];
  operators: OperatorItem[];
}

export function LayananClient({ layanan, operators }: LayananClientProps) {
  const [confirmOpId, setConfirmOpId] = useState<number | null>(null);
  const [confirmLayId, setConfirmLayId] = useState<number | null>(null);
  const [savedPrefixId, setSavedPrefixId] = useState<number | null>(null);

  return (
    <div className="pb-24">
      <div className="bg-gradient-to-br from-[#0059AD] via-[#004D97] to-[#003D7A] px-4 pb-16 pt-5 text-white md:rounded-3xl md:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/billing"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25 active:scale-95"
            aria-label="Kembali ke Akun"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Layanan &amp; Operator</h1>
            <p className="text-xs text-blue-100">
              Atur kategori layanan &amp; prefix nomor operator (format koma tanpa spasi)
            </p>
          </div>
        </div>
      </div>

      <div className="mx-4 -mt-11 space-y-5 md:mx-0">
        {/* Operator & Prefix Nomor */}
        <div className="rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Daftar Operator &amp; Prefix Nomor
              </h2>
              <p className="text-[11px] text-slate-500">
                Contoh: <code className="rounded bg-slate-100 px-1">0811,0812,0813</code> (tanpa spasi setelah koma)
              </p>
            </div>

            <form action={seedOperatorStandarAction}>
              <button
                type="submit"
                className="rounded-xl bg-[#FFC107] px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
              >
                + Isi Prefix Standar (7)
              </button>
            </form>
          </div>

          <form action={addOperatorAction} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-5">
            <input
              type="text"
              name="nama"
              required
              maxLength={30}
              placeholder="Nama Operator (mis. By.U)"
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold outline-none focus:border-[#0059AD] sm:col-span-2"
            />
            <input
              type="text"
              name="prefix"
              placeholder="Prefix (mis. 0851)"
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs outline-none focus:border-[#0059AD] sm:col-span-2"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#0059AD] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#004587] active:scale-95"
            >
              Tambah
            </button>
          </form>

          {operators.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              Belum ada operator. Klik <strong>+ Isi Prefix Standar (7)</strong> untuk langsung mengisi Telkomsel, By.U, Indosat, XL, Axis, Tri, dan Smartfren.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {operators.map((op) => (
                <li key={op.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-900">{op.nama}</span>
                    {confirmOpId !== op.id ? (
                      <button
                        type="button"
                        onClick={() => setConfirmOpId(op.id)}
                        className="text-xs font-semibold text-rose-500 hover:underline"
                      >
                        Hapus
                      </button>
                    ) : (
                      <form
                        action={async () => {
                          await deleteOperatorAction(op.id);
                          setConfirmOpId(null);
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <button
                          type="submit"
                          className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white"
                        >
                          Ya, Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmOpId(null)}
                          className="text-[10px] font-semibold text-slate-500"
                        >
                          Batal
                        </button>
                      </form>
                    )}
                  </div>
                  <form
                    action={async (fd) => {
                      await updateOperatorPrefixAction(fd);
                      setSavedPrefixId(op.id);
                      setTimeout(() => setSavedPrefixId(null), 2000);
                    }}
                    className="mt-1.5 flex gap-2"
                  >
                    <input type="hidden" name="id" value={op.id} />
                    <input
                      type="text"
                      name="prefix"
                      defaultValue={op.prefix ?? ''}
                      placeholder="0811,0812,..."
                      className="flex-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-[11px] text-slate-700 outline-none focus:border-[#0059AD]"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#EEF4FB] px-3 py-1.5 text-[11px] font-bold text-[#0059AD] hover:bg-[#dce8f7] active:scale-95"
                    >
                      {savedPrefixId === op.id ? 'Tersimpan ✓' : 'Simpan Prefix'}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Layanan */}
        <div className="rounded-2xl bg-white p-4 shadow-xs sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900">Daftar Layanan</h2>
            <form action={seedLayananStandarAction}>
              <button
                type="submit"
                className="rounded-xl bg-[#EEF4FB] px-3.5 py-1.5 text-xs font-bold text-[#0059AD] transition hover:bg-[#dce8f7] active:scale-95"
              >
                + Isi Layanan Standar (24)
              </button>
            </form>
          </div>

          <form action={addLayananAction} className="mt-3 flex gap-2">
            <input
              type="text"
              name="nama"
              required
              maxLength={40}
              placeholder="Tambah layanan baru..."
              className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#0059AD]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#0059AD] px-4 py-2 text-xs font-bold text-white hover:bg-[#004587] active:scale-95"
            >
              Tambah
            </button>
          </form>

          {layanan.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              Belum ada layanan. Klik &ldquo;Isi Layanan Standar (24)&rdquo; untuk mengisi otomatis.
            </p>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {layanan.map((l) => {
                const icon = getLayananIcon(l.nama);
                return (
                  <li
                    key={l.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {icon && (
                        <img
                          src={icon}
                          alt=""
                          className="h-5 w-5 shrink-0 object-contain"
                        />
                      )}
                      <span className="truncate text-xs font-semibold text-slate-800">
                        {l.nama}
                      </span>
                    </div>
                    {confirmLayId !== l.id ? (
                      <button
                        type="button"
                        onClick={() => setConfirmLayId(l.id)}
                        className="ml-2 text-[11px] font-medium text-rose-600 hover:underline"
                      >
                        Hapus
                      </button>
                    ) : (
                      <form
                        action={async () => {
                          await deleteLayananAction(l.id);
                          setConfirmLayId(null);
                        }}
                        className="ml-2 flex items-center gap-1"
                      >
                        <button
                          type="submit"
                          className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white"
                        >
                          Ya
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmLayId(null)}
                          className="text-[10px] text-slate-500"
                        >
                          Batal
                        </button>
                      </form>
                    )}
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
