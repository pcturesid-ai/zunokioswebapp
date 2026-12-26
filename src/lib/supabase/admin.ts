import { createClient } from '@supabase/supabase-js';
import { env } from '@/lib/env';

/**
 * Service-role client khusus server (webhook pembayaran & tugas admin billing).
 * Jangan pernah di-import di komponen client.
 */
export function createAdminClient() {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.');
  }
  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
