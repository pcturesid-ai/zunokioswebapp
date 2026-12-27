'use client';

import { useActionState, useEffect, useState } from 'react';
import type {
  AdminActionState,
  AdminAuditLog,
  AnnouncementVariant,
  PlatformAnnouncement,
  PlatformSettings,
} from '@/modules/admin/types';
import {
  createAnnouncementAction,
  deleteAnnouncementAction,
  toggleAnnouncementAction,
  updatePlatformSettingsAction,
} from '@/modules/admin/actions';
import { formatTanggalWaktuWib } from '@/lib/format';
import { formatShortIdDate } from './adminUtils';

interface AdminPengumumanClientProps {
  settings: PlatformSettings;
  announcements: PlatformAnnouncement[];
  auditLogs: AdminAuditLog[];
}

const initialState: AdminActionState = {};

const VARIANT_BADGE: Record<AnnouncementVariant, string> = {
  info: 'bg-sky-100 text-sky-700',
  promo: 'bg-emerald-100 text-emerald-700',
  warning: 'bg-amber-100 text-amber-800',
  maintenance: 'bg-rose-100 text-rose-700',
};

export function AdminPengumumanClient({
  settings,
  announcements,
  auditLogs,
}: AdminPengumumanClientProps) {
  const [notice, setNotice] = useState<string | null>(null);

  const [setState, setAction, isSavingSettings] = useActionState(
    updatePlatformSettingsAction,
    initialState,
  );
  const [annState, annAction, isCreatingAnn] = useActionState(
    createAnnouncementAction,
    initialState,
  );

  useEffect(() => {
    if (setState.success) setNotice(setState.success);
  }, [setState]);

  useEffect(() => {
    if (annState.success) setNotice(annState.success);
  }, [annState]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
          Pengumuman, Pengaturan &amp; Log Sistem
        </h1>
        <p className="text-xs text-slate-500">
          Atur identitas SaaS global, nomor WhatsApp pembayaran, kirim broadcast ke semua Beranda kios, dan audit aktivitas admin.
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800"
        >
          <span>✓ {notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-bold">
            ×
          </button>
        </div>
      )}

      {/* Pengaturan Global SaaS */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
        <h2 className="text-sm font-extrabold text-slate-900">
          Pengaturan Global Platform
        </h2>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Nomor WA &amp; rekening di sini langsung dipakai di menu <strong>Akun → Paket Langganan</strong> seluruh kios.
        </p>

        <form action={setAction} className="mt-4 space-y-3">
          {setState.error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {setState.error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">Nama Platform</label>
              <input
                type="text"
                name="platformName"
                required
                defaultValue={settings.platform_name}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Nomor WhatsApp Admin (Format 628xxx)
              </label>
              <input
                type="text"
                name="adminWhatsapp"
                required
                defaultValue={settings.admin_whatsapp}
                placeholder="6281234567890"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Harga Default Bulanan (Rp)
              </label>
              <input
                type="number"
                name="defaultPriceIdr"
                min={0}
                defaultValue={settings.default_price_idr}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-extrabold text-[#0059AD] outline-none focus:border-[#0059AD]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Durasi Trial Kios Baru (Hari)
              </label>
              <input
                type="number"
                name="defaultTrialDays"
                min={0}
                defaultValue={settings.default_trial_days}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Nama Bank / Metode Pembayaran
              </label>
              <input
                type="text"
                name="paymentBankName"
                defaultValue={settings.payment_bank_name}
                placeholder="BRI / BCA / QRIS"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#0059AD]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Nomor Rekening / E-Wallet
              </label>
              <input
                type="text"
                name="paymentAccountNumber"
                defaultValue={settings.payment_account_number}
                placeholder="1234567890"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono font-bold outline-none focus:border-[#0059AD]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-bold text-slate-600">
                Atas Nama Rekening
              </label>
              <input
                type="text"
                name="paymentAccountHolder"
                defaultValue={settings.payment_account_holder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#0059AD]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800">
            <input
              type="checkbox"
              name="allowRegistration"
              defaultChecked={settings.allow_registration}
              className="h-4 w-4 rounded accent-[#0059AD]"
            />
            Izinkan pendaftaran pengguna &amp; kios baru
          </label>

          <button
            type="submit"
            disabled={isSavingSettings}
            className="rounded-xl bg-[#0059AD] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#004587] disabled:opacity-60"
          >
            {isSavingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Global'}
          </button>
        </form>
      </div>

      {/* Broadcast Pengumuman */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
        <h2 className="text-sm font-extrabold text-slate-900">
          Broadcast Pengumuman ke Beranda Kios
        </h2>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Pengumuman aktif akan otomatis muncul di atas kartu ringkasan pada Beranda semua pengguna.
        </p>

        <form action={annAction} className="mt-4 space-y-2.5 rounded-2xl bg-slate-50 p-4">
          {annState.error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {annState.error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              type="text"
              name="title"
              required
              maxLength={120}
              placeholder="Judul pengumuman"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD] sm:col-span-2"
            />
            <select
              name="variant"
              defaultValue="info"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
            >
              <option value="info">Info</option>
              <option value="promo">Promo</option>
              <option value="warning">Peringatan</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>
          <textarea
            name="body"
            required
            rows={2}
            maxLength={1000}
            placeholder="Isi pesan pengumuman yang jelas dan singkat..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#0059AD]"
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold">Berlaku s/d (opsional):</span>
              <input
                type="date"
                name="expiresAt"
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isCreatingAnn}
              className="rounded-xl bg-[#FFC107] px-4 py-2 text-xs font-extrabold text-slate-900 shadow-xs hover:brightness-95 disabled:opacity-60"
            >
              {isCreatingAnn ? 'Mengirim...' : 'Publikasikan'}
            </button>
          </div>
        </form>

        <div className="mt-4 divide-y divide-slate-100">
          {announcements.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Belum ada pengumuman yang dibuat.
            </p>
          ) : (
            announcements.map((a) => (
              <div key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${VARIANT_BADGE[a.variant]}`}>
                      {a.variant}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${a.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                      {a.is_active ? 'Tayang' : 'Disembunyikan'}
                    </span>
                    {a.expires_at && (
                      <span className="text-[10px] text-slate-400">
                        s/d {formatShortIdDate(a.expires_at)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-extrabold text-slate-900">{a.title}</p>
                  <p className="text-xs text-slate-600">{a.body}</p>
                </div>

                <div className="flex shrink-0 gap-1.5">
                  <form action={toggleAnnouncementAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <input type="hidden" name="nextActive" value={String(!a.is_active)} />
                    <button
                      type="submit"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {a.is_active ? 'Matikan' : 'Tayangkan'}
                    </button>
                  </form>
                  <form action={deleteAnnouncementAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button
                      type="submit"
                      className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                    >
                      Hapus
                    </button>
                  </form>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Full Audit Log */}
      <div id="audit" className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
        <h2 className="text-sm font-extrabold text-slate-900">
          Log Audit Admin Lengkap ({auditLogs.length})
        </h2>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Semua perubahan penting oleh tim Super Admin tercatat permanen.
        </p>

        {auditLogs.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Belum ada log audit.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-800">{log.summary}</p>
                  <p className="text-[10px] text-slate-400">
                    {log.admin_email || 'Admin'} · {formatTanggalWaktuWib(log.created_at)}
                  </p>
                </div>
                <span className="self-start rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-slate-600 sm:self-auto">
                  {log.action}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
