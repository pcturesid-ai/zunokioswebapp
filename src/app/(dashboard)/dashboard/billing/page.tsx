import { requireUser } from '@/lib/auth/guard';
import { CreateKiosForm } from '@/components/auth/CreateKiosForm';
import { logoutAction } from '@/modules/auth/actions';

const PLANS = [
  {
    code: 'juragan',
    name: 'Zuno Kios Full Access',
    price: 'Rp 35.000',
    period: '/bulan',
    features: [
      'Semua fitur pembukuan & kasir terbuka',
      'Multi-kasir (Owner + Kasir)',
      'Catatan hutang / kasbon pelanggan',
      'Cetak struk & bagikan WhatsApp',
      'Kalender transaksi & ekspor Excel/PDF',
    ],
  },
];

export default async function BillingPage() {
  const ctx = await requireUser();

  return (
    <div className="space-y-6 p-4 md:p-0">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
          Akun, Kios &amp; Langganan
        </h1>
        <p className="text-xs text-slate-500 sm:text-sm">
          Kelola profil kios, akun, dan paket langganan bulanan.
        </p>
      </div>

      {/* Profil Akun & Kios */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Profil Kios
            </p>
            <p className="mt-1 text-base font-extrabold text-slate-900">
              {ctx.kiosNama ?? 'Belum diatur'}
            </p>
            <p className="text-xs text-slate-500">{ctx.email}</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Keluar Akun
            </button>
          </form>
        </div>

        {!ctx.kiosId && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-700">
              Buat Nama Konter / Kios Kamu:
            </p>
            <CreateKiosForm />
          </div>
        )}
      </div>

      {/* Paket Langganan */}
      {PLANS.map((plan) => (
        <div
          key={plan.code}
          className="rounded-2xl border-2 border-[#0059AD] bg-white p-6 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-[#FFC107] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-900">
                Trial 14 Hari
              </span>
              <h2 className="mt-2 text-lg font-extrabold text-slate-900">{plan.name}</h2>
            </div>
            <div className="text-right">
              <span className="text-2xl font-extrabold text-[#0059AD]">{plan.price}</span>
              <span className="text-xs text-slate-500">{plan.period}</span>
            </div>
          </div>

          <ul className="mt-4 space-y-2 text-xs text-slate-600 sm:text-sm">
            {plan.features.map((f) => (
              <li key={f} className="flex items-center gap-2">
                <span className="font-bold text-emerald-600">✓</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
