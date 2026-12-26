import { requireUser } from '@/lib/auth/guard';
import { getTransaksiList } from '@/modules/transaksi/queries';
import { DashboardOverview } from '@/components/dashboard/DashboardOverview';

export default async function DashboardPage() {
  const ctx = await requireUser();
  const transaksi = await getTransaksiList(200);

  return <DashboardOverview transaksi={transaksi} kiosNama={ctx.kiosNama} />;
}
