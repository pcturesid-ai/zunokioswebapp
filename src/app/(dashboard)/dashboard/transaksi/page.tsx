import { getTransaksiList } from '@/modules/transaksi/queries';
import { getProdukList } from '@/modules/produk/queries';
import { getLayananAndOperator } from '@/modules/layanan/queries';
import { TransaksiClient } from '@/components/transaksi/TransaksiClient';

export default async function TransaksiPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string; new?: string }>;
}) {
  const params = await searchParams;
  const [transaksi, produk, { operators }] = await Promise.all([
    getTransaksiList(300),
    getProdukList(),
    getLayananAndOperator(),
  ]);

  const initialTab = params.kategori || params.new === '1' ? 'input' : 'riwayat';

  return (
    <TransaksiClient
      initialData={transaksi}
      produkList={produk}
      operators={operators}
      initialKategori={params.kategori}
      initialTab={initialTab}
    />
  );
}
