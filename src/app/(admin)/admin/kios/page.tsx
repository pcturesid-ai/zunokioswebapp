import { getAdminPlans, getAdminTenants } from '@/modules/admin/queries';
import { AdminKiosClient } from '@/components/admin/AdminKiosClient';

export const dynamic = 'force-dynamic';

export default async function AdminKiosPage() {
  const [tenants, plans] = await Promise.all([
    getAdminTenants(),
    getAdminPlans(),
  ]);

  return <AdminKiosClient tenants={tenants} plans={plans} />;
}
