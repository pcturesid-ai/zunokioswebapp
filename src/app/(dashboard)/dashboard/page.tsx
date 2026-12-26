import { requireUser } from '@/lib/auth/guard';
import { getTransaksiList } from '@/modules/transaksi/queries';
import { CreateKiosForm } from '@/components/auth/CreateKiosForm';
import { DashboardOverview } from '@/components/dashboard/DashboardOverview';

export default async function DashboardPage() {
  const ctx = await requireUser();
  const transaksi = await getTransaksiList(200);

  return (
    <div className="space-y-5">
      {!ctx.kiosId && (
        <div className="rounded-2xl border border-amber-200/80 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-slate-900">
                Lengkapi Profil Kios Kamu
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Buat nama kios pertamamu untuk mengaktifkan fitur cabang &amp; langganan.
              </p>
              <CreateKiosForm />
            </div>
          </div>
        </div>
      )}

      <DashboardOverview transaksi={transaksi} />
    </div>
  );
}
