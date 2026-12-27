import { requireUser } from '@/lib/auth/guard';
import { createClient } from '@/lib/supabase/server';
import { getPlatformSettings } from '@/modules/admin/queries';
import { AkunClient } from '@/components/akun/AkunClient';

export const dynamic = 'force-dynamic';

export default async function BillingPage() {
  const supabase = await createClient();
  const [ctx, txCountRes, prodCountRes, platformSettings] = await Promise.all([
    requireUser(),
    supabase.from('transaksi').select('id', { count: 'exact', head: true }),
    supabase.from('produk').select('id', { count: 'exact', head: true }),
    getPlatformSettings(),
  ]);

  return (
    <AkunClient
      kiosId={ctx.kiosId}
      kiosNama={ctx.kiosNama}
      email={ctx.email}
      role={ctx.role}
      totalTransaksi={txCountRes.count ?? 0}
      totalProduk={prodCountRes.count ?? 0}
      isPlatformAdmin={ctx.isPlatformAdmin}
      isSuspended={ctx.isSuspended}
      subscription={ctx.subscription}
      platformSettings={platformSettings}
    />
  );
}
