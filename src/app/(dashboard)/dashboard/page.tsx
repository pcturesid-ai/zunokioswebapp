import { requireUser } from '@/lib/auth/guard';
import { getTransaksiList } from '@/modules/transaksi/queries';
import { getActiveAnnouncements } from '@/modules/admin/queries';
import { getOrSeedDompetList } from '@/modules/dompet/queries';
import { DashboardOverview } from '@/components/dashboard/DashboardOverview';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const [ctx, transaksi, announcements, dompetList] = await Promise.all([
    requireUser(),
    getTransaksiList(200),
    getActiveAnnouncements(),
    getOrSeedDompetList(),
  ]);

  return (
    <DashboardOverview
      transaksi={transaksi}
      dompetList={dompetList}
      kiosNama={ctx.kiosNama}
      isPlatformAdmin={ctx.isPlatformAdmin}
      announcements={announcements}
    />
  );
}
