import {
  getAdminInvoices,
  getAdminPlans,
  getAdminTenants,
} from '@/modules/admin/queries';
import { AdminPembayaranClient } from '@/components/admin/AdminPembayaranClient';

export const dynamic = 'force-dynamic';

export default async function AdminPembayaranPage() {
  const [invoices, tenants, plans] = await Promise.all([
    getAdminInvoices(),
    getAdminTenants(),
    getAdminPlans(),
  ]);

  return (
    <AdminPembayaranClient
      invoices={invoices}
      tenants={tenants}
      plans={plans}
    />
  );
}
