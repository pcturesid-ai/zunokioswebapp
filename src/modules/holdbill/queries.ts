import { createClient } from '@/lib/supabase/server';
import type { HoldBill, NotaCartItem } from './types';

export async function getHoldBills(): Promise<HoldBill[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('hold_bills')
      .select('id,user_id,nama_pelanggan,catatan,items,created_at,updated_at')
      .order('updated_at', { ascending: false })
      .limit(50);

    if (error || !data) return [];

    return data.map((r) => ({
      id: Number(r.id),
      user_id: String(r.user_id),
      nama_pelanggan: String(r.nama_pelanggan),
      catatan: String(r.catatan ?? ''),
      items: Array.isArray(r.items) ? (r.items as NotaCartItem[]) : [],
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  } catch {
    return [];
  }
}
