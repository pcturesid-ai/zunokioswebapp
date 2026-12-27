import { requireUser } from '@/lib/auth/guard';
import { getProdukList } from '@/modules/produk/queries';
import { getLayananAndOperator } from '@/modules/layanan/queries';
import { KasirClient } from '@/components/transaksi/KasirClient';

export default async function KasirPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string; jenis?: string }>;
}) {
  const params = await searchParams;
  const [ctx, produk, { operators }] = await Promise.all([
    requireUser(),
    getProdukList(),
    getLayananAndOperator(),
  ]);

  const initialJenis = params.jenis === 'pengeluaran' ? 'pengeluaran' : 'penjualan';

  return (
    <KasirClient
      produkList={produk}
      operators={operators}
      kiosNama={ctx.kiosNama}
      initialKategori={params.kategori}
      initialJenis={initialJenis}
    />
  );
}
