import { requireUser } from '@/lib/auth/guard';
import { getTransaksiList } from '@/modules/transaksi/queries';
import { TransaksiClient } from '@/components/transaksi/TransaksiClient';

export default async function TransaksiPage() {
  const [ctx, transaksi] = await Promise.all([
    requireUser(),
    getTransaksiList(300),
  ]);
  return <TransaksiClient initialData={transaksi} kiosNama={ctx.kiosNama} />;
}
