import {
  getAdminAnnouncements,
  getAdminAuditLogs,
  getPlatformSettings,
} from '@/modules/admin/queries';
import { AdminPengumumanClient } from '@/components/admin/AdminPengumumanClient';

export const dynamic = 'force-dynamic';

export default async function AdminPengumumanPage() {
  const [settings, announcements, auditLogs] = await Promise.all([
    getPlatformSettings(),
    getAdminAnnouncements(),
    getAdminAuditLogs(60),
  ]);

  return (
    <AdminPengumumanClient
      settings={settings}
      announcements={announcements}
      auditLogs={auditLogs}
    />
  );
}
