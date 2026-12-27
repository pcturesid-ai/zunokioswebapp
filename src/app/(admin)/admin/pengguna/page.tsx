import { requirePlatformAdmin } from '@/lib/auth/guard';
import { getAdminUsers } from '@/modules/admin/queries';
import { AdminPenggunaClient } from '@/components/admin/AdminPenggunaClient';

export const dynamic = 'force-dynamic';

export default async function AdminPenggunaPage() {
  const [ctx, users] = await Promise.all([
    requirePlatformAdmin(),
    getAdminUsers(),
  ]);

  return (
    <AdminPenggunaClient
      users={users}
      currentAdminUserId={ctx.userId}
    />
  );
}
