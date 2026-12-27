'use client';

import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import type { TarifTransferBank } from '@/modules/transfer/defaults';
import { DEFAULT_TARIF_TRANSFER } from '@/modules/transfer/defaults';
import {
  createTarifTransferAction,
  deleteTarifTransferAction,
  seedDefaultTarifTransferAction,
  updateTarifTransferAction,
} from '@/modules/transfer/actions';
import type { ActionResult } from '@/modules/transaksi/actions';
import { formatRupiah } from '@/lib/format';

interface TarifTransferClientProps {
  initialData: TarifTransferBank[];
}

const initialState: ActionResult = {};

export function TarifTransferClient({ initialData }: TarifTransferClientProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [createState, createAction, isCreating] = useActionState(
    createTarifTransferAction,
    initialState,
  );
  const [editState, editAction, isEditing] = useActionState(
    updateTarifTransferAction,
    initialState,
  );
  const [seedState, seedAction, isSeeding] = useActionState(
    seedDefaultTarifTransferAction,
    initialState,
  );

  useEffect(() => {
    if (createState.success) {
      setShowAdd(false);
      setNotice(createState.success);
    }
  }, [createState]);

  useEffect(() => {
    if (editState.success) {
      setEditingId(null);
      setNotice(editState.success);
    }
  }, [editState]);

  useEffect(() => {
    if (seedState.success) {
      setNotice(seedState.success);
    }
  }, [seedState]);

  return (
    <div className="pb-24">
      {/* Top Blue Header */}
      <div className="bg-gradient-to-br from-[#0059AD] via-[#004D97] to-[#003D7A] px-4 pb-16 pt-5 text-white md:rounded-3xl md:px-6">
        <div className="flex items-center justify-between gap-3">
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
              <h1 className="text-xl font-extrabold tracking-tight">Tarif Transfer Bank</h1>
              <p className="text-xs text-blue-100">
                Atur tarif admin &amp; modal bank per rentang nominal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowAdd((v) => !v);
              setNotice(null);
            }}
            className="shrink-0 rounded-xl bg-[#FFC107] px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
          >
            {showAdd ? 'Tutup' : '+ Rentang'}
          </button>
        </div>
      </div>

      <div className="mx-4 -mt-11 space-y-4 md:mx-0">
        {notice && (
          <div
            role="status"
            className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 shadow-xs"
          >
            <span>✓ {notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="font-bold text-emerald-700"
            >
              ×
            </button>
          </div>
        )}

        {(createState.error || editState.error || seedState.error) && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 shadow-xs"
          >
            {createState.error || editState.error || seedState.error}
          </div>
        )}

        {/* Form Tambah Rentang Nominal Baru */}
        {showAdd && (
          <div className="rounded-2xl border border-[#0059AD]/20 bg-white p-4 shadow-md shadow-slate-200/70 animate-zk-fade-in">
            <h2 className="text-sm font-extrabold text-slate-900">
              Tambah Rentang Tarif Baru
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Tarif admin otomatis terpilih saat kasir memasukkan nominal transfer.
            </p>
            <form action={createAction} className="mt-3 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Nominal Minimal (Rp)
                  </label>
                  <input
                    type="number"
                    name="min_nominal"
                    min={0}
                    required
                    placeholder="10000"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Nominal Maksimal (Rp)
                  </label>
                  <input
                    type="number"
                    name="max_nominal"
                    min={0}
                    required
                    placeholder="500000"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Admin Pelanggan (Rp)
                  </label>
                  <input
                    type="number"
                    name="tarif_admin"
                    min={0}
                    required
                    placeholder="7000"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-extrabold text-[#0059AD] outline-none focus:border-[#0059AD]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Modal Bank / App (Rp)
                  </label>
                  <input
                    type="number"
                    name="modal_admin"
                    min={0}
                    defaultValue={2500}
                    required
                    placeholder="2500"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-[#0059AD]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isCreating}
                className="w-full rounded-xl bg-[#0059AD] py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#004587] active:scale-[0.98] disabled:opacity-60"
              >
                {isCreating ? 'Menyimpan...' : 'Simpan Rentang Tarif'}
              </button>
            </form>
          </div>
        )}

        {/* Daftar Tarif Tersimpan */}
        <div className="rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Daftar Tarif ({initialData.length} rentang)
              </h2>
              <p className="text-[11px] text-slate-500">
                Laba per transfer = Admin Pelanggan − Modal Bank
              </p>
            </div>
            <Link
              href="/dashboard/kasir?kategori=Trf%20Bank"
              className="rounded-xl bg-[#EEF4FB] px-3 py-1.5 text-xs font-extrabold text-[#0059AD] transition hover:bg-[#dce8f7] active:scale-95"
            >
              Buka Kasir Trf Bank →
            </Link>
          </div>

          {initialData.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm font-bold text-slate-800">
                Belum ada tarif transfer tersimpan
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Klik tombol di bawah untuk langsung mengisi {DEFAULT_TARIF_TRANSFER.length} rentang tarif konter standar, lalu sesuaikan kapan saja.
              </p>
              <form action={seedAction} className="mt-4 inline-block">
                <button
                  type="submit"
                  disabled={isSeeding}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#0059AD] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-95 disabled:opacity-60"
                >
                  {isSeeding
                    ? 'Mengisi Tarif Standar...'
                    : `+ Isi Tarif Standar (${DEFAULT_TARIF_TRANSFER.length})`}
                </button>
              </form>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {initialData.map((tier) => {
                const laba = tier.tarif_admin - tier.modal_admin;
                const isRowEditing = editingId === tier.id;

                return (
                  <div key={tier.id} className="py-3.5">
                    {isRowEditing ? (
                      <form action={editAction} className="space-y-2.5 rounded-2xl bg-[#F8FAFC] p-3">
                        <input type="hidden" name="id" value={tier.id} />
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-1 block text-[10px] font-bold text-slate-500">
                              Min Nominal
                            </label>
                            <input
                              type="number"
                              name="min_nominal"
                              min={0}
                              required
                              defaultValue={tier.min_nominal}
                              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold outline-none focus:border-[#0059AD]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] font-bold text-slate-500">
                              Maks Nominal
                            </label>
                            <input
                              type="number"
                              name="max_nominal"
                              min={0}
                              required
                              defaultValue={tier.max_nominal}
                              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold outline-none focus:border-[#0059AD]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] font-bold text-slate-500">
                              Admin Pelanggan
                            </label>
                            <input
                              type="number"
                              name="tarif_admin"
                              min={0}
                              required
                              defaultValue={tier.tarif_admin}
                              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#0059AD] outline-none focus:border-[#0059AD]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] font-bold text-slate-500">
                              Modal Bank
                            </label>
                            <input
                              type="number"
                              name="modal_admin"
                              min={0}
                              required
                              defaultValue={tier.modal_admin}
                              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold outline-none focus:border-[#0059AD]"
                            />
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="flex-1 rounded-xl border border-slate-200 bg-white py-1.5 text-xs font-bold text-slate-600"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            disabled={isEditing}
                            className="flex-1 rounded-xl bg-[#0059AD] py-1.5 text-xs font-extrabold text-white disabled:opacity-60"
                          >
                            {isEditing ? 'Menyimpan...' : 'Simpan'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-slate-900">
                            {formatRupiah(tier.min_nominal)} – {formatRupiah(tier.max_nominal)}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                            <span>
                              Modal Bank: <strong>{formatRupiah(tier.modal_admin)}</strong>
                            </span>
                            <span>·</span>
                            <span className="font-bold text-emerald-700">
                              Laba {formatRupiah(laba)}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <div className="text-right">
                            <p className="text-[10px] font-semibold uppercase text-slate-400">
                              Admin
                            </p>
                            <p className="text-sm font-extrabold tabular-nums text-[#0059AD]">
                              {formatRupiah(tier.tarif_admin)}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 border-l border-slate-100 pl-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(tier.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-200 active:scale-95"
                            >
                              Ubah
                            </button>

                            {confirmDeleteId !== tier.id ? (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(tier.id)}
                                className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 transition hover:bg-rose-100 active:scale-95"
                              >
                                Hapus
                              </button>
                            ) : (
                              <form
                                action={async () => {
                                  await deleteTarifTransferAction(tier.id);
                                  setConfirmDeleteId(null);
                                }}
                              >
                                <button
                                  type="submit"
                                  className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white"
                                >
                                  Ya
                                </button>
                              </form>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
