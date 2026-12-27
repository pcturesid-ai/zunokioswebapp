import {
  getAdminAuditLogs,
  getAdminOverview,
  getPlatformSettings,
} from '@/modules/admin/queries';
import { AdminOverviewClient } from '@/components/admin/AdminOverviewClient';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const [overview, auditLogs, settings] = await Promise.all([
    getAdminOverview(),
    getAdminAuditLogs(10),
    getPlatformSettings(),
  ]);

  return (
    <AdminOverviewClient
      overview={overview}
      auditLogs={auditLogs}
      platformName={settings.platform_name}
    />
  );
}
