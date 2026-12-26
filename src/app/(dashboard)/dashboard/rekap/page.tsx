import { getTransaksiList } from '@/modules/transaksi/queries';
import { RekapClient } from '@/components/rekap/RekapClient';

export default async function RekapPage() {
  const transaksi = await getTransaksiList(500);
  return <RekapClient transaksi={transaksi} />;
}
