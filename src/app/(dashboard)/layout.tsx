import type { ReactNode } from 'react';
import { requireUser } from '@/lib/auth/guard';
import { DashboardShell } from '@/components/layout/DashboardShell';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const ctx = await requireUser();

  return (
    <DashboardShell
      email={ctx.email}
      kiosNama={ctx.kiosNama}
      role={ctx.role}
      isPlatformAdmin={ctx.isPlatformAdmin}
      isSuspended={ctx.isSuspended}
      subscriptionExpired={Boolean(ctx.subscription?.isExpired)}
    >
      {children}
    </DashboardShell>
  );
}
