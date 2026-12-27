import { getLayananAndOperator } from '@/modules/layanan/queries';
import { LayananClient } from '@/components/layanan/LayananClient';

export default async function LayananPage() {
  const { layanan, operators } = await getLayananAndOperator();
  return <LayananClient layanan={layanan} operators={operators} />;
}
