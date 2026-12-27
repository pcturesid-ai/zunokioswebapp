'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import type { AdminActionState, AdminUserRow } from '@/modules/admin/types';
import {
  addPlatformAdminAction,
  removePlatformAdminAction,
} from '@/modules/admin/actions';
import { formatTanggalWaktuWib } from '@/lib/format';
import { formatShortIdDate } from './adminUtils';

interface AdminPenggunaClientProps {
  users: AdminUserRow[];
  currentAdminUserId: string;
}

const initialState: AdminActionState = {};

export function AdminPenggunaClient({
  users,
  currentAdminUserId,
}: AdminPenggunaClientProps) {
  const [query, setQuery] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'verified' | 'unverified'>('all');
  const [notice, setNotice] = useState<string | null>(null);

  const [addState, addAction, isAdding] = useActionState(
    addPlatformAdminAction,
    initialState,
  );

  useEffect(() => {
    if (addState.success) {
      setNotice(addState.success);
    }
  }, [addState]);

  const adminUsers = useMemo(() => users.filter((u) => u.admin_role), [users]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (filterRole === 'admin' && !u.admin_role) return false;
      if (filterRole === 'verified' && !u.email_confirmed_at) return false;
      if (filterRole === 'unverified' && u.email_confirmed_at) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.kios_list.some((k) => k.nama.toLowerCase().includes(q))
      );
    });
  }, [users, query, filterRole]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-5">
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
          Pengguna &amp; Tim Admin
        </h1>
        <p className="text-xs text-slate-500">
          Kelola akses Super Admin platform dan pantau seluruh akun terdaftar ({users.length} pengguna).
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

      {/* Tim Super Admin Management Card */}
      <div className="rounded-2xl border border-[#0059AD]/20 bg-white p-4 shadow-xs sm:p-5">
        <h2 className="text-sm font-extrabold text-slate-900">
          Tim Admin Platform ({adminUsers.length})
        </h2>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Akun yang ada di daftar ini dapat membuka dashboard <code>/admin</code>.
        </p>

        <form action={addAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            name="email"
            required
            placeholder="Email pengguna terdaftar (mis. admin@domain.com)"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#0059AD]"
          />
          <select
            name="role"
            defaultValue="super_admin"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none focus:border-[#0059AD]"
          >
            <option value="super_admin">Super Admin</option>
            <option value="support">Support</option>
          </select>
          <button
            type="submit"
            disabled={isAdding}
            className="rounded-xl bg-[#0059AD] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#004587] disabled:opacity-60"
          >
            {isAdding ? 'Menyimpan...' : '+ Tetapkan Admin'}
          </button>
        </form>
        {addState.error && (
          <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {addState.error}
          </p>
        )}

        <div className="mt-4 divide-y divide-slate-100">
          {adminUsers.map((admin) => {
            const isSelf = admin.id === currentAdminUserId;
            return (
              <div key={admin.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-xs font-extrabold text-slate-900">
                      {admin.email}
                    </p>
                    <span className="rounded-full bg-[#FFC107] px-2 py-0.5 text-[9px] font-black uppercase text-slate-900">
                      {admin.admin_role === 'support' ? 'Support' : 'Super Admin'}
                    </span>
                    {isSelf && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-500">
                        Akun Anda
                      </span>
                    )}
                  </div>
                </div>
                {!isSelf && (
                  <form action={removePlatformAdminAction}>
                    <input type="hidden" name="userId" value={admin.id} />
                    <button
                      type="submit"
                      className="rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                    >
                      Cabut Akses
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Direktori Semua Pengguna */}
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
            <svg className="h-4 w-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari email atau nama kios..."
              className="w-full bg-transparent text-xs font-medium outline-none sm:text-sm"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                { key: 'all', label: 'Semua' },
                { key: 'admin', label: 'Admin' },
                { key: 'verified', label: 'Terverifikasi' },
                { key: 'unverified', label: 'Belum Verifikasi' },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilterRole(f.key)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  filterRole === f.key
                    ? 'bg-[#0059AD] text-white'
                    : 'border border-slate-200 bg-white text-slate-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs">
          {filteredUsers.map((u) => (
            <div
              key={u.id}
              className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-extrabold text-slate-900">
                    {u.email}
                  </p>
                  {u.email_confirmed_at ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      ✓ Verified
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                      Belum Verifikasi
                    </span>
                  )}
                  {u.admin_role && (
                    <span className="rounded-full bg-[#FFC107] px-2 py-0.5 text-[10px] font-black uppercase text-slate-900">
                      {u.admin_role === 'support' ? 'Support' : 'Admin'}
                    </span>
                  )}
                </div>

                <p className="mt-1 text-[11px] text-slate-500">
                  Daftar: {formatShortIdDate(u.created_at)} · Login terakhir:{' '}
                  {u.last_sign_in_at ? formatTanggalWaktuWib(u.last_sign_in_at) : 'Belum pernah'}
                </p>

                {u.kios_list.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {u.kios_list.map((k) => (
                      <span
                        key={`${u.id}-${k.kios_id}`}
                        className="rounded-lg bg-[#EEF4FB] px-2 py-0.5 text-[10px] font-bold text-[#0059AD]"
                      >
                        {k.nama} ({k.role})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {!u.admin_role && (
                <form action={addAction} className="shrink-0">
                  <input type="hidden" name="email" value={u.email} />
                  <input type="hidden" name="role" value="super_admin" />
                  <button
                    type="submit"
                    className="rounded-xl border border-[#0059AD]/25 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0059AD] hover:bg-[#EEF4FB]"
                  >
                    Jadikan Admin
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
