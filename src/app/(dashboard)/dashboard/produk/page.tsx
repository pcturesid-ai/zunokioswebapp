import { getProdukList } from '@/modules/produk/queries';
import { ProdukClient } from '@/components/produk/ProdukClient';

export default async function ProdukPage() {
  const produk = await getProdukList();
  return <ProdukClient initialData={produk} />;
}
