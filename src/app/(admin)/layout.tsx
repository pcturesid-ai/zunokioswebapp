import type { ReactNode } from 'react';
import { requirePlatformAdmin } from '@/lib/auth/guard';
import { AdminShell } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const ctx = await requirePlatformAdmin();

  return (
    <AdminShell email={ctx.email} adminRole={ctx.adminRole}>
      {children}
    </AdminShell>
  );
}
