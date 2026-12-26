import { requireUser } from '@/lib/auth/guard';
import { getTransaksiList } from '@/modules/transaksi/queries';
import { CreateKiosForm } from '@/components/auth/CreateKiosForm';
import { DashboardOverview } from '@/components/dashboard/DashboardOverview';

export default async function DashboardPage() {
  const ctx = await requireUser();
  const transaksi = await getTransaksiList(200);

  return (
    <div>
      {!ctx.kiosId && (
        <div className="mx-4 mb-3 mt-3 rounded-2xl border border-amber-200 bg-white p-4 shadow-xs md:mx-0 md:mt-0">
          <h2 className="text-sm font-bold text-slate-900">Lengkapi Profil Kios Kamu</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Buat nama konter pertamamu untuk mengaktifkan fitur cabang &amp; langganan.
          </p>
          <CreateKiosForm />
        </div>
      )}

      <DashboardOverview transaksi={transaksi} kiosNama={ctx.kiosNama} />
    </div>
  );
}
