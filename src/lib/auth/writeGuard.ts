import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Memastikan kios tidak dibekukan dan langganannya masih aktif sebelum mutasi data.
 * Mengembalikan pesan error (bahasa Indonesia) jika tidak diizinkan, atau null jika boleh menulis.
 */
export async function checkKiosWriteAllowed(
  supabase: SupabaseClient,
  userId: string,
): Promise<string | null> {
  try {
    const [{ data: adminRow }, { data: memberRow }] = await Promise.all([
      supabase
        .from('platform_admins')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('kios_members')
        .select('kios_id, kios(is_suspended)')
        .eq('user_id', userId)
        .limit(1)
        .maybeSingle(),
    ]);

    if (adminRow) {
      return null;
    }

    let kiosId: string | null = memberRow ? String(memberRow.kios_id) : null;
    let isSuspended = false;

    if (memberRow) {
      const kRel = memberRow.kios as
        | { is_suspended?: boolean }
        | { is_suspended?: boolean }[]
        | null;
      isSuspended = Boolean(Array.isArray(kRel) ? kRel[0]?.is_suspended : kRel?.is_suspended);
    } else {
      const { data: ownedKios } = await supabase
        .from('kios')
        .select('id, is_suspended')
        .eq('owner_id', userId)
        .limit(1)
        .maybeSingle();
      if (ownedKios) {
        kiosId = String(ownedKios.id);
        isSuspended = Boolean(ownedKios.is_suspended);
      }
    }

    if (isSuspended) {
      return 'Kios Anda sedang dibekukan sementara oleh Admin. Hubungi Admin di menu Akun.';
    }

    if (kiosId) {
      const { data: subRow } = await supabase
        .from('subscriptions')
        .select('status, current_period_end')
        .eq('kios_id', kiosId)
        .maybeSingle();
      if (subRow) {
        const endMs = new Date(String(subRow.current_period_end)).getTime();
        if (
          subRow.status === 'past_due' ||
          subRow.status === 'canceled' ||
          Number.isNaN(endMs) ||
          endMs <= Date.now()
        ) {
          return 'Masa aktif langganan kios sudah berakhir. Silakan perpanjang di menu Akun.';
        }
      }
    }
  } catch {
    // Abaikan jika tabel migrasi 015 belum diterapkan
  }

  return null;
}
