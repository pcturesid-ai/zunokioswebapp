import { requireUser } from '@/lib/auth/guard';
import { getDompetMutasiList, getOrSeedDompetList } from '@/modules/dompet/queries';
import { DompetClient } from '@/components/dompet/DompetClient';

export const dynamic = 'force-dynamic';

export default async function DompetPage() {
  const [, dompetList, mutasiList] = await Promise.all([
    requireUser(),
    getOrSeedDompetList(),
    getDompetMutasiList(100),
  ]);

  return <DompetClient initialDompet={dompetList} initialMutasi={mutasiList} />;
}
