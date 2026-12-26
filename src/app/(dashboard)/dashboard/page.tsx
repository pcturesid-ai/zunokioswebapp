import { requireUser } from '@/lib/auth/guard';
import { getTransaksiList } from '@/modules/transaksi/queries';
import { CreateKiosForm } from '@/components/auth/CreateKiosForm';
import { DashboardOverview } from '@/components/dashboard/DashboardOverview';

export default async function DashboardPage() {
  const ctx = await requireUser();
  const transaksi = await getTransaksiList(200);

  return (
    <div className="space-y-6">
      {!ctx.kiosId && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="text-base font-semibold text-amber-900">
            Lengkapi Profil Kios Kamu
          </h2>
          <p className="mt-1 text-sm text-amber-800">
            Akun kamu belum terhubung ke kios. Buat kios pertamamu di bawah ini untuk
            mulai mengelola cabang &amp; langganan.
          </p>
          <CreateKiosForm />
        </div>
      )}

      <DashboardOverview transaksi={transaksi} />
    </div>
  );
}
