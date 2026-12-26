'use client';

import { useActionState } from 'react';
import { createKiosAction, type AuthActionState } from '@/modules/auth/actions';

const initialState: AuthActionState = {};

export function CreateKiosForm() {
  const [state, formAction, isPending] = useActionState(createKiosAction, initialState);

  return (
    <form action={formAction} className="mt-4 space-y-3">
      {state.error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          name="namaKios"
          type="text"
          required
          maxLength={80}
          placeholder="Nama konter / kios kamu"
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20"
        />
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-blue-dark disabled:opacity-60"
        >
          {isPending ? 'Menyimpan...' : 'Buat Kios'}
        </button>
      </div>
    </form>
  );
}
