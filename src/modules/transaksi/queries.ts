import { createClient } from '@/lib/supabase/server';
import type { Transaksi } from './types';

export async function getTransaksiList(limit = 200): Promise<Transaksi[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('transaksi')
      .select('id,user_id,tgl,jenis,kategori,ket,harga,modal,contoh,nomor,created_at')
      .order('tgl', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return data.map((r) => ({
      ...r,
      harga: Number(r.harga),
      modal: Number(r.modal),
    })) as Transaksi[];
  } catch {
    return [];
  }
}
