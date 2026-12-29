'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  adjustSaldoDompetAction,
  createDompetAction,
  deleteDompetAction,
  transferDompetAction,
  updateDompetAction,
  type DompetActionResult,
} from '@/modules/dompet/actions';
import {
  JENIS_MUTASI_LABEL,
  TIPE_DOMPET_LABEL,
  type Dompet,
  type DompetMutasi,
  type TipeDompet,
} from '@/modules/dompet/types';
import { formatRupiah, formatTanggalWaktuWib, todayIso } from '@/lib/format';

interface DompetClientProps {
  initialDompet: Dompet[];
  initialMutasi: DompetMutasi[];
}

const initialState: DompetActionResult = {};

const TIPE_COLOR: Record<TipeDompet, string> = {
  tunai: 'bg-emerald-50 text-emerald-700',
  server: 'bg-[#EEF4FB] text-[#0059AD]',
  bank: 'bg-indigo-50 text-indigo-700',
  ewallet: 'bg-amber-50 text-amber-800',
};

export function DompetClient({ initialDompet, initialMutasi }: DompetClientProps) {
  const [activePanel, setActivePanel] = useState<
    'none' | 'transfer' | 'adjust' | 'add'
  >('none');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Transfer form state
  const [dariId, setDariId] = useState<string>(
    initialDompet[0] ? String(initialDompet[0].id) : '',
  );
  const [keId, setKeId] = useState<string>(
    initialDompet[1] ? String(initialDompet[1].id) : '',
  );
  const [transferNominal, setTransferNominal] = useState('');
  const [transferAdmin, setTransferAdmin] = useState('0');
  const [transferKet, setTransferKet] = useState('');

  // Adjust / Opname form state
  const [adjustDompetId, setAdjustDompetId] = useState<string>(
    initialDompet[0] ? String(initialDompet[0].id) : '',
  );
  const [adjustMode, setAdjustMode] = useState<'tambah_modal' | 'tarik_pribadi' | 'penyesuaian'>(
    'penyesuaian',
  );
  const [adjustNilai, setAdjustNilai] = useState('');
  const [adjustKet, setAdjustKet] = useState('');

  const [createState, createAction, isCreating] = useActionState(
    createDompetAction,
    initialState,
  );
  const [updateState, updateAction, isUpdating] = useActionState(
    updateDompetAction,
    initialState,
  );
  const [transferState, transferAction, isTransferring] = useActionState(
    transferDompetAction,
    initialState,
  );
  const [adjustState, adjustAction, isAdjusting] = useActionState(
    adjustSaldoDompetAction,
    initialState,
  );

  useEffect(() => {
    if (createState.success) {
      setNotice(createState.success);
      setActivePanel('none');
    }
  }, [createState]);
  useEffect(() => {
    if (updateState.success) {
      setNotice(updateState.success);
      setEditingId(null);
    }
  }, [updateState]);
  useEffect(() => {
    if (transferState.success) {
      setNotice(transferState.success);
      setTransferNominal('');
      setTransferAdmin('0');
      setTransferKet('');
      setActivePanel('none');
    }
  }, [transferState]);
  useEffect(() => {
    if (adjustState.success) {
      setNotice(adjustState.success);
      setAdjustNilai('');
      setAdjustKet('');
      setActivePanel('none');
    }
  }, [adjustState]);

  const totalSaldo = useMemo(
    () => initialDompet.filter((d) => d.aktif).reduce((sum, d) => sum + d.saldo, 0),
    [initialDompet],
  );

  const selectedAdjustWallet = useMemo(
    () => initialDompet.find((d) => String(d.id) === adjustDompetId) ?? null,
    [initialDompet, adjustDompetId],
  );

  const today = todayIso();

  return (
    <div className="pb-24">
      {/* Top Blue Header */}
      <div className="bg-gradient-to-br from-[#0059AD] via-[#004D97] to-[#003D7A] px-4 pb-16 pt-5 text-white md:rounded-3xl md:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25 active:scale-95"
              aria-label="Kembali ke Beranda"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-extrabold tracking-tight">
                Dompet &amp; Saldo
              </h1>
              <p className="truncate text-xs text-blue-100">
                Pisah modal laci tunai, server pulsa, bank &amp; e-wallet
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActivePanel(activePanel === 'add' ? 'none' : 'add')}
            className="shrink-0 rounded-xl bg-[#FFC107] px-3 py-2 text-xs font-extrabold text-slate-900 shadow-xs transition hover:brightness-95 active:scale-95"
          >
            {activePanel === 'add' ? 'Tutup' : '+ Dompet'}
          </button>
        </div>

        <div className="mt-4 rounded-2xl bg-white/12 p-4 backdrop-blur-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-100">
            Total Saldo Gabungan Konter
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight sm:text-3xl">
            {formatRupiah(totalSaldo)}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                setActivePanel(activePanel === 'transfer' ? 'none' : 'transfer')
              }
              className={`rounded-xl py-2 text-xs font-extrabold transition active:scale-95 ${
                activePanel === 'transfer'
                  ? 'bg-[#FFC107] text-slate-900'
                  : 'bg-white text-[#0059AD]'
              }`}
            >
              ⇄ Pindah Saldo
            </button>
            <button
              type="button"
              onClick={() =>
                setActivePanel(activePanel === 'adjust' ? 'none' : 'adjust')
              }
              className={`rounded-xl py-2 text-xs font-extrabold transition active:scale-95 ${
                activePanel === 'adjust'
                  ? 'bg-[#FFC107] text-slate-900'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              ± Opname / Modal
            </button>
          </div>
        </div>
      </div>

      <div className="mx-4 -mt-10 space-y-4 md:mx-0">
        {notice && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-xs"
          >
            <span>✓ {notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-sm font-bold text-emerald-700">
              ×
            </button>
          </div>
        )}

        {/* Form Pindah / Top-Up Saldo Antar-Dompet */}
        {activePanel === 'transfer' && (
          <form
            action={transferAction}
            className="space-y-3 rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70"
          >
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Pindah / Top-Up Saldo Antar-Dompet
              </h2>
              <p className="text-[11px] text-slate-500">
                Tidak dihitung rugi/pengeluaran — mis. setor Laci Tunai ke BRI atau isi saldo Server Pulsa.
              </p>
            </div>
            {transferState.error && (
              <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {transferState.error}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Dari Dompet
                </label>
                <select
                  name="dari_dompet_id"
                  value={dariId}
                  onChange={(e) => setDariId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-bold outline-none"
                >
                  {initialDompet.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nama} ({formatRupiah(d.saldo)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Ke Dompet
                </label>
                <select
                  name="ke_dompet_id"
                  value={keId}
                  onChange={(e) => setKeId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-bold outline-none"
                >
                  {initialDompet.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nama} ({formatRupiah(d.saldo)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Nominal (Rp)
                </label>
                <input
                  type="number"
                  name="nominal"
                  min={1}
                  required
                  value={transferNominal}
                  onChange={(e) => setTransferNominal(e.target.value)}
                  placeholder="500000"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-extrabold outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Biaya Admin (Rp)
                </label>
                <input
                  type="number"
                  name="biaya_admin"
                  min={0}
                  value={transferAdmin}
                  onChange={(e) => setTransferAdmin(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-bold outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                name="tgl"
                defaultValue={today}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
              />
              <input
                type="text"
                name="ket"
                maxLength={120}
                value={transferKet}
                onChange={(e) => setTransferKet(e.target.value)}
                placeholder="Catatan (opsional)"
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={isTransferring}
              className="w-full rounded-xl bg-[#0059AD] py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
            >
              {isTransferring ? 'Memproses...' : 'Simpan Pindah Saldo'}
            </button>
          </form>
        )}

        {/* Form Opname / Tambah Modal / Tarik Pribadi */}
        {activePanel === 'adjust' && (
          <form
            action={adjustAction}
            className="space-y-3 rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70"
          >
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Opname / Tambah Modal / Tarik Pribadi
              </h2>
              <p className="text-[11px] text-slate-500">
                Gunakan <strong>Opname</strong> saat pertama kali mengisi saldo awal agar cocok dengan uang asli di laci &amp; rekening.
              </p>
            </div>
            {adjustState.error && (
              <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {adjustState.error}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Pilih Dompet
                </label>
                <select
                  name="dompet_id"
                  value={adjustDompetId}
                  onChange={(e) => setAdjustDompetId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-bold outline-none"
                >
                  {initialDompet.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nama} ({formatRupiah(d.saldo)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Jenis Perubahan
                </label>
                <select
                  name="mode"
                  value={adjustMode}
                  onChange={(e) =>
                    setAdjustMode(
                      e.target.value as 'tambah_modal' | 'tarik_pribadi' | 'penyesuaian',
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-bold outline-none"
                >
                  <option value="penyesuaian">Opname (Samakan Saldo Nyata)</option>
                  <option value="tambah_modal">+ Tambah Modal</option>
                  <option value="tarik_pribadi">- Tarik Pribadi</option>
                </select>
              </div>
            </div>
            {selectedAdjustWallet && adjustMode === 'penyesuaian' && (
              <p className="rounded-lg bg-[#EEF4FB] px-3 py-1.5 text-[11px] font-semibold text-[#0059AD]">
                Saldo tercatat saat ini: <strong>{formatRupiah(selectedAdjustWallet.saldo)}</strong>
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                name="nilai"
                required
                value={adjustNilai}
                onChange={(e) => setAdjustNilai(e.target.value)}
                placeholder={
                  adjustMode === 'penyesuaian' ? 'Saldo nyata sekarang' : 'Nominal Rp'
                }
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-extrabold outline-none"
              />
              <input
                type="text"
                name="ket"
                maxLength={120}
                value={adjustKet}
                onChange={(e) => setAdjustKet(e.target.value)}
                placeholder="Catatan (opsional)"
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
              />
            </div>
            <input type="hidden" name="tgl" value={today} />
            <button
              type="submit"
              disabled={isAdjusting}
              className="w-full rounded-xl bg-[#0059AD] py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
            >
              {isAdjusting ? 'Menyimpan...' : 'Simpan Perubahan Saldo'}
            </button>
          </form>
        )}

        {/* Form Tambah Dompet Baru */}
        {activePanel === 'add' && (
          <form
            action={createAction}
            className="space-y-3 rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70"
          >
            <h2 className="text-sm font-extrabold text-slate-900">
              Tambah Dompet Baru
            </h2>
            {createState.error && (
              <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {createState.error}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                name="nama"
                required
                maxLength={50}
                placeholder="Mis. Digipos / Seabank"
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold outline-none"
              />
              <select
                name="tipe"
                defaultValue="server"
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-bold outline-none"
              >
                <option value="tunai">Tunai (Laci)</option>
                <option value="server">Server Pulsa</option>
                <option value="bank">Bank / ATM</option>
                <option value="ewallet">E-Wallet / QRIS</option>
              </select>
            </div>
            <input
              type="number"
              name="saldo_awal"
              placeholder="Saldo awal (Rp, boleh 0)"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold outline-none"
            />
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" name="is_default_modal" className="h-4 w-4 accent-[#0059AD]" />
                Default sumber modal
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" name="is_default_terima" className="h-4 w-4 accent-emerald-600" />
                Default terima bayar
              </label>
            </div>
            <button
              type="submit"
              disabled={isCreating}
              className="w-full rounded-xl bg-[#0059AD] py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
            >
              {isCreating ? 'Menyimpan...' : 'Simpan Dompet'}
            </button>
          </form>
        )}

        {/* Daftar Kartu Dompet */}
        <div className="space-y-2.5">
          {initialDompet.map((d) => {
            const isEditing = editingId === d.id;
            const isConfirmDel = confirmDeleteId === d.id;
            return (
              <div
                key={d.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
              >
                {isEditing ? (
                  <form action={updateAction} className="space-y-2.5">
                    <input type="hidden" name="id" value={d.id} />
                    {updateState.error && (
                      <p className="text-xs text-rose-600">{updateState.error}</p>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        name="nama"
                        defaultValue={d.nama}
                        required
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                      />
                      <select
                        name="tipe"
                        defaultValue={d.tipe}
                        className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-bold"
                      >
                        <option value="tunai">Tunai</option>
                        <option value="server">Server Pulsa</option>
                        <option value="bank">Bank</option>
                        <option value="ewallet">E-Wallet</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-700">
                      <label className="flex items-center gap-1">
                        <input type="checkbox" name="aktif" defaultChecked={d.aktif} />
                        Aktif
                      </label>
                      <label className="flex items-center gap-1">
                        <input
                          type="checkbox"
                          name="is_default_modal"
                          defaultChecked={d.is_default_modal}
                        />
                        Default Modal
                      </label>
                      <label className="flex items-center gap-1">
                        <input
                          type="checkbox"
                          name="is_default_terima"
                          defaultChecked={d.is_default_terima}
                        />
                        Default Terima
                      </label>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg px-3 py-1 text-xs font-semibold text-slate-500"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={isUpdating}
                        className="rounded-lg bg-[#0059AD] px-3 py-1 text-xs font-bold text-white"
                      >
                        Simpan
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-extrabold text-slate-900">{d.nama}</p>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${TIPE_COLOR[d.tipe]}`}>
                          {TIPE_DOMPET_LABEL[d.tipe]}
                        </span>
                        {d.is_default_terima && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold text-emerald-800">
                            Terima
                          </span>
                        )}
                        {d.is_default_modal && (
                          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[9px] font-extrabold text-[#0059AD]">
                            Modal
                          </span>
                        )}
                        {!d.aktif && (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[9px] font-bold text-slate-600">
                            Off
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-1 text-base font-extrabold tabular-nums ${
                          d.saldo < 0 ? 'text-rose-600' : 'text-slate-900'
                        }`}
                      >
                        {formatRupiah(d.saldo)}
                      </p>
                      {d.saldo < 0 && (
                        <p className="text-[10px] font-semibold text-rose-600">
                          Saldo minus — silakan lakukan Opname / Pindah Saldo
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustDompetId(String(d.id));
                          setAdjustMode('penyesuaian');
                          setActivePanel('adjust');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="rounded-lg bg-[#EEF4FB] px-2.5 py-1 text-[11px] font-bold text-[#0059AD]"
                      >
                        Opname
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(d.id)}
                        className="text-xs font-semibold text-slate-500 hover:text-[#0059AD]"
                      >
                        Edit
                      </button>
                      {!isConfirmDel ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(d.id)}
                          className="text-xs font-semibold text-rose-500 hover:underline"
                        >
                          Hapus
                        </button>
                      ) : (
                        <form
                          action={async () => {
                            await deleteDompetAction(d.id);
                            setConfirmDeleteId(null);
                          }}
                          className="flex items-center gap-1"
                        >
                          <button
                            type="submit"
                            className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white"
                          >
                            Ya
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[10px] font-semibold text-slate-500"
                          >
                            Batal
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Riwayat Mutasi Dompet */}
        <div className="rounded-2xl bg-white p-4 shadow-xs">
          <h2 className="mb-3 text-sm font-extrabold text-slate-900">
            Riwayat Mutasi Dompet
          </h2>
          {initialMutasi.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">
              Belum ada mutasi saldo. Gunakan Opname atau Pindah Saldo di atas.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {initialMutasi.map((m) => (
                <div key={m.id} className="flex items-start justify-between gap-2 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800">
                      {JENIS_MUTASI_LABEL[m.jenis]}
                      {m.kode_nota ? ` · ${m.kode_nota}` : ''}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {m.dari_dompet?.nama && m.ke_dompet?.nama
                        ? `${m.dari_dompet.nama} → ${m.ke_dompet.nama}`
                        : m.ke_dompet?.nama
                          ? `Ke: ${m.ke_dompet.nama}`
                          : m.dari_dompet?.nama
                            ? `Dari: ${m.dari_dompet.nama}`
                            : m.ket}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {formatTanggalWaktuWib(m.created_at, m.tgl)}
                      {m.ket && (m.dari_dompet || m.ke_dompet) ? ` · ${m.ket}` : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-extrabold tabular-nums text-slate-900">
                      {formatRupiah(m.nominal)}
                    </p>
                    {m.biaya_admin > 0 && (
                      <p className="text-[10px] text-rose-500">
                        adm {formatRupiah(m.biaya_admin)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
