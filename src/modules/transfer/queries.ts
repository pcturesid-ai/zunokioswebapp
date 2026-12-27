import { createClient } from '@/lib/supabase/server';
import type { TarifTransferBank } from './defaults';

export async function getTarifTransferList(): Promise<TarifTransferBank[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('tarif_transfer_bank')
      .select('id,user_id,min_nominal,max_nominal,tarif_admin,modal_admin,created_at')
      .order('min_nominal', { ascending: true })
      .order('id', { ascending: true });

    if (error || !data) return [];

    return data.map((row) => ({
      id: Number(row.id),
      user_id: String(row.user_id),
      min_nominal: Number(row.min_nominal),
      max_nominal: Number(row.max_nominal),
      tarif_admin: Number(row.tarif_admin),
      modal_admin: Number(row.modal_admin),
      created_at: String(row.created_at),
    }));
  } catch {
    return [];
  }
}
