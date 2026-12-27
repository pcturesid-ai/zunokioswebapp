import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { env } from '@/lib/env';

export interface ActiveSubscriptionInfo {
  status: 'trialing' | 'active' | 'past_due' | 'canceled';
  currentPeriodEnd: string;
  planName: string;
  priceIdr: number;
  isExpired: boolean;
  daysLeft: number;
}

export interface TenantContext {
  userId: string;
  email: string | undefined;
  kiosId: string | null;
  kiosNama: string | null;
  role: 'owner' | 'kasir' | null;
  isPlatformAdmin: boolean;
  adminRole: 'super_admin' | 'support' | null;
  isSuspended: boolean;
  subscription: ActiveSubscriptionInfo | null;
}

export const requireUser = cache(async (): Promise<TenantContext> => {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    redirect('/login?error=supabase_unconfigured');
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  let kiosId: string | null = null;
  let kiosNama: string | null = null;
  let role: 'owner' | 'kasir' | null = null;
  let isSuspended = false;
  let isPlatformAdmin = false;
  let adminRole: 'super_admin' | 'support' | null = null;
  let subscription: ActiveSubscriptionInfo | null = null;

  try {
    const [adminRes, memberRes] = await Promise.all([
      supabase
        .from('platform_admins')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle(),
      supabase
        .from('kios_members')
        .select('kios_id, role, kios(id, nama, is_suspended)')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle(),
    ]);

    if (adminRes.data) {
      isPlatformAdmin = true;
      adminRole = (adminRes.data.role as 'super_admin' | 'support') ?? 'super_admin';
    }

    if (memberRes.data) {
      kiosId = memberRes.data.kios_id as string;
      role = memberRes.data.role as 'owner' | 'kasir';
      const kiosRel = memberRes.data.kios as
        | { id?: string; nama?: string; is_suspended?: boolean }
        | { id?: string; nama?: string; is_suspended?: boolean }[]
        | null;
      const kiosObj = Array.isArray(kiosRel) ? kiosRel[0] : kiosRel;
      kiosNama = kiosObj?.nama ?? null;
      isSuspended = Boolean(kiosObj?.is_suspended);
    } else {
      const { data: ownedKios } = await supabase
        .from('kios')
        .select('id, nama, is_suspended')
        .eq('owner_id', user.id)
        .limit(1)
        .maybeSingle();

      if (ownedKios) {
        kiosId = String(ownedKios.id);
        kiosNama = ownedKios.nama ? String(ownedKios.nama) : null;
        isSuspended = Boolean(ownedKios.is_suspended);
        role = 'owner';
      }
    }

    if (kiosId) {
      const { data: subRow } = await supabase
        .from('subscriptions')
        .select('status, current_period_end, plans(name, monthly_price_idr)')
        .eq('kios_id', kiosId)
        .maybeSingle();

      if (subRow) {
        const endIso = String(subRow.current_period_end);
        const endMs = new Date(endIso).getTime();
        const status = subRow.status as ActiveSubscriptionInfo['status'];
        const daysLeft = Number.isNaN(endMs)
          ? 0
          : Math.floor((endMs - Date.now()) / 86400000);
        const isExpired =
          status === 'past_due' ||
          status === 'canceled' ||
          Number.isNaN(endMs) ||
          endMs <= Date.now();
        const planRel = subRow.plans as
          | { name?: string; monthly_price_idr?: number }
          | { name?: string; monthly_price_idr?: number }[]
          | null;
        const planObj = Array.isArray(planRel) ? planRel[0] : planRel;

        subscription = {
          status,
          currentPeriodEnd: endIso,
          planName: planObj?.name ?? 'Zuno Kios',
          priceIdr: Number(planObj?.monthly_price_idr ?? 35000),
          isExpired,
          daysLeft,
        };
      }
    }
  } catch {
    // Abaikan jika tabel migrasi terbaru belum diterapkan ke Supabase
  }

  return {
    userId: user.id,
    email: user.email,
    kiosId,
    kiosNama,
    role,
    isPlatformAdmin,
    adminRole,
    isSuspended,
    subscription,
  };
});

export async function requirePlatformAdmin(): Promise<TenantContext> {
  const ctx = await requireUser();
  if (!ctx.isPlatformAdmin) {
    redirect('/dashboard');
  }
  return ctx;
}
