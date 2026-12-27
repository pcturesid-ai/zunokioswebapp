import { requireUser } from '@/lib/auth/guard';
import { getTarifTransferList } from '@/modules/transfer/queries';
import { TarifTransferClient } from '@/components/transfer/TarifTransferClient';

export const dynamic = 'force-dynamic';

export default async function TarifTransferPage() {
  const [, tarifList] = await Promise.all([
    requireUser(),
    getTarifTransferList(),
  ]);

  return <TarifTransferClient initialData={tarifList} />;
}
