import { requireUser } from '@/lib/auth/guard';
import { getProdukList } from '@/modules/produk/queries';
import { getLayananAndOperator } from '@/modules/layanan/queries';
import { getTarifTransferList } from '@/modules/transfer/queries';
import { getAvailableStokUnits } from '@/modules/stok/queries';
import { getOrSeedDompetList } from '@/modules/dompet/queries';
import { getHoldBills } from '@/modules/holdbill/queries';
import { KasirClient } from '@/components/transaksi/KasirClient';

export default async function KasirPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string; jenis?: string; sn?: string }>;
}) {
  const params = await searchParams;
  const [
    ctx,
    produk,
    { operators },
    tarifTransferList,
    stokUnits,
    dompetList,
    holdBills,
  ] = await Promise.all([
    requireUser(),
    getProdukList(),
    getLayananAndOperator(),
    getTarifTransferList(),
    getAvailableStokUnits(),
    getOrSeedDompetList(),
    getHoldBills(),
  ]);

  const initialJenis =
    params.jenis === 'pengeluaran' ? 'pengeluaran' : 'penjualan';

  return (
    <KasirClient
      produkList={produk}
      operators={operators}
      tarifTransferList={tarifTransferList}
      stokUnits={stokUnits}
      dompetList={dompetList}
      initialHoldBills={holdBills}
      kiosNama={ctx.kiosNama}
      initialKategori={params.kategori}
      initialJenis={initialJenis}
      initialNomor={params.sn}
    />
  );
}
