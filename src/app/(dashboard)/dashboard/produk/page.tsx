import { getProdukList } from '@/modules/produk/queries';
import { getLayananAndOperator } from '@/modules/layanan/queries';
import { ProdukClient } from '@/components/produk/ProdukClient';

export default async function ProdukPage() {
  const [produk, { layanan, operators }] = await Promise.all([
    getProdukList(),
    getLayananAndOperator(),
  ]);
  return (
    <ProdukClient
      initialData={produk}
      customLayanan={layanan.map((l) => l.nama)}
      customOperators={operators.map((o) => o.nama)}
    />
  );
}
