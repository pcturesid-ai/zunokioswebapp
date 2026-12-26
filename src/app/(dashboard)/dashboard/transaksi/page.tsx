import { getTransaksiList } from '@/modules/transaksi/queries';
import { TransaksiClient } from '@/components/transaksi/TransaksiClient';

export default async function TransaksiPage() {
  const transaksi = await getTransaksiList(300);
  return <TransaksiClient initialData={transaksi} />;
}
