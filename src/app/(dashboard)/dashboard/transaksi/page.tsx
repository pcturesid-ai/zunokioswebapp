import { getTransaksiList } from '@/modules/transaksi/queries';
import { getProdukList } from '@/modules/produk/queries';
import { TransaksiClient } from '@/components/transaksi/TransaksiClient';

export default async function TransaksiPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string; new?: string }>;
}) {
  const params = await searchParams;
  const [transaksi, produk] = await Promise.all([
    getTransaksiList(300),
    getProdukList(),
  ]);

  const initialTab = params.kategori || params.new === '1' ? 'input' : 'riwayat';

  return (
    <TransaksiClient
      initialData={transaksi}
      produkList={produk}
      initialKategori={params.kategori}
      initialTab={initialTab}
    />
  );
}
