import { requireUser } from '@/lib/auth/guard';
import { getProdukList } from '@/modules/produk/queries';
import { getStokUnitList } from '@/modules/stok/queries';
import { StokVoucherClient } from '@/components/stok/StokVoucherClient';

export default async function StokVoucherPage({
  searchParams,
}: {
  searchParams: Promise<{ produk?: string; status?: string }>;
}) {
  const params = await searchParams;
  const [, produkList, stokList] = await Promise.all([
    requireUser(),
    getProdukList(),
    getStokUnitList(),
  ]);

  const parsedProdukId = params.produk ? Number(params.produk) : null;
  const initialProdukId =
    parsedProdukId && Number.isInteger(parsedProdukId) && parsedProdukId > 0
      ? parsedProdukId
      : null;

  return (
    <StokVoucherClient
      initialStok={stokList}
      produkList={produkList}
      initialProdukId={initialProdukId}
      initialStatus={params.status}
    />
  );
}
