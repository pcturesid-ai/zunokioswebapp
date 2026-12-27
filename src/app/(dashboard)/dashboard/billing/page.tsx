import { requireUser } from '@/lib/auth/guard';
import { getTransaksiList } from '@/modules/transaksi/queries';
import { getProdukList } from '@/modules/produk/queries';
import { getPlatformSettings } from '@/modules/admin/queries';
import { AkunClient } from '@/components/akun/AkunClient';

export const dynamic = 'force-dynamic';

export default async function BillingPage() {
  const [ctx, transaksi, produk, platformSettings] = await Promise.all([
    requireUser(),
    getTransaksiList(500),
    getProdukList(),
    getPlatformSettings(),
  ]);

  return (
    <AkunClient
      kiosId={ctx.kiosId}
      kiosNama={ctx.kiosNama}
      email={ctx.email}
      role={ctx.role}
      totalTransaksi={transaksi.length}
      totalProduk={produk.length}
      isPlatformAdmin={ctx.isPlatformAdmin}
      isSuspended={ctx.isSuspended}
      subscription={ctx.subscription}
      platformSettings={platformSettings}
    />
  );
}
