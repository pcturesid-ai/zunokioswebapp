import { requireUser } from '@/lib/auth/guard';
import { getTransaksiList } from '@/modules/transaksi/queries';
import { getActiveAnnouncements } from '@/modules/admin/queries';
import { DashboardOverview } from '@/components/dashboard/DashboardOverview';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const [ctx, transaksi, announcements] = await Promise.all([
    requireUser(),
    getTransaksiList(200),
    getActiveAnnouncements(),
  ]);

  return (
    <DashboardOverview
      transaksi={transaksi}
      kiosNama={ctx.kiosNama}
      isPlatformAdmin={ctx.isPlatformAdmin}
      announcements={announcements}
    />
  );
}
