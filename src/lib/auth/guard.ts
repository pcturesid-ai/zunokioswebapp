import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { env } from '@/lib/env';

export interface TenantContext {
  userId: string;
  email: string | undefined;
  kiosId: string | null;
  kiosNama: string | null;
  role: 'owner' | 'kasir' | null;
}

export async function requireUser(): Promise<TenantContext> {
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

  try {
    const { data: membership } = await supabase
      .from('kios_members')
      .select('kios_id, role, kios(nama)')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle();

    if (membership) {
      kiosId = membership.kios_id as string;
      role = membership.role as 'owner' | 'kasir';
      const kiosRel = membership.kios as { nama?: string } | { nama?: string }[] | null;
      if (Array.isArray(kiosRel)) {
        kiosNama = kiosRel[0]?.nama ?? null;
      } else {
        kiosNama = kiosRel?.nama ?? null;
      }
    }
  } catch {
    // Abaikan jika tabel migrasi 010 belum diterapkan ke Supabase
  }

  return {
    userId: user.id,
    email: user.email,
    kiosId,
    kiosNama,
    role,
  };
}
