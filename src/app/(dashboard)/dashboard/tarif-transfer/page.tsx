import { requireUser } from '@/lib/auth/guard';
import { getTarifTransferList } from '@/modules/transfer/queries';
import { TarifTransferClient } from '@/components/transfer/TarifTransferClient';

export const dynamic = 'force-dynamic';

export default async function TarifTransferPage() {
  await requireUser();
  const tarifList = await getTarifTransferList();

  return <TarifTransferClient initialData={tarifList} />;
}
