import { getProdukList } from '@/modules/produk/queries';
import { getLayananAndOperator } from '@/modules/layanan/queries';
import { KasirClient } from '@/components/transaksi/KasirClient';

export default async function KasirPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string }>;
}) {
  const params = await searchParams;
  const [produk, { operators }] = await Promise.all([
    getProdukList(),
    getLayananAndOperator(),
  ]);

  return (
    <KasirClient
      produkList={produk}
      operators={operators}
      initialKategori={params.kategori}
    />
  );
}
