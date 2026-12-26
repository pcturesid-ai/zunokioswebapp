import { requireUser } from '@/lib/auth/guard';
import { getTransaksiList } from '@/modules/transaksi/queries';
import { getProdukList } from '@/modules/produk/queries';
import { AkunClient } from '@/components/akun/AkunClient';

export default async function BillingPage() {
  const [ctx, transaksi, produk] = await Promise.all([
    requireUser(),
    getTransaksiList(500),
    getProdukList(),
  ]);

  return (
    <AkunClient
      kiosId={ctx.kiosId}
      kiosNama={ctx.kiosNama}
      email={ctx.email}
      role={ctx.role}
      totalTransaksi={transaksi.length}
      totalProduk={produk.length}
    />
  );
}
