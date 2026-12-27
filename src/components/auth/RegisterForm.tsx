'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { registerAction, type AuthActionState } from '@/modules/auth/actions';

const initialState: AuthActionState = {};

export function RegisterForm() {
  const [showPass, setShowPass] = useState(false);
  const [state, formAction, isPending] = useActionState(registerAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
        >
          {state.error}
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700"
        >
          {state.success}
        </div>
      )}

      <div>
        <label htmlFor="namaKios" className="mb-1.5 block text-xs font-bold text-slate-700">
          Nama Konter / Kios
        </label>
        <input
          id="namaKios"
          name="namaKios"
          type="text"
          required
          maxLength={80}
          placeholder="Contoh: Zuno Cell"
          className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#0059AD] focus:bg-white focus:ring-2 focus:ring-[#0059AD]/15"
        />
      </div>

      <div>
        <label htmlFor="email" className="mb-1.5 block text-xs font-bold text-slate-700">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="nama@email.com"
          className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#0059AD] focus:bg-white focus:ring-2 focus:ring-[#0059AD]/15"
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-xs font-bold text-slate-700">
          Kata Sandi
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPass ? 'text' : 'password'}
            required
            minLength={6}
            autoComplete="new-password"
            placeholder="Minimal 6 karakter"
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 pr-16 text-sm font-medium text-slate-900 outline-none focus:border-[#0059AD] focus:bg-white focus:ring-2 focus:ring-[#0059AD]/15"
          />
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#0059AD]"
          >
            {showPass ? 'Tutup' : 'Lihat'}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0059AD] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending && (
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
            <path className="opacity-90" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3Z" />
          </svg>
        )}
        {isPending ? 'Mendaftarkan...' : 'Daftar Sekarang'}
      </button>

      <p className="text-center text-xs text-slate-600">
        Sudah punya akun?{' '}
        <Link href="/login" className="font-bold text-[#0059AD] hover:underline">
          Masuk di sini
        </Link>
      </p>
    </form>
  );
}
