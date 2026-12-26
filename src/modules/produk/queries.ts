import { createClient } from '@/lib/supabase/server';
import type { Produk } from './types';

export async function getProdukList(): Promise<Produk[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('produk')
      .select(
        'id,user_id,nama,varian,kategori,operator,sub,submenu,harga_jual,modal,aktif,kode_produk,kode_vendor,harga_vendor,markup,created_at',
      )
      .order('kategori', { ascending: true })
      .order('nama', { ascending: true })
      .order('harga_jual', { ascending: true });

    if (error || !data) return [];

    return data.map((r) => ({
      ...r,
      varian: r.varian ?? null,
      harga_jual: Number(r.harga_jual),
      modal: Number(r.modal),
      aktif: Boolean(r.aktif),
      harga_vendor: r.harga_vendor == null ? null : Number(r.harga_vendor),
      markup: r.markup == null ? null : Number(r.markup),
    })) as Produk[];
  } catch {
    return [];
  }
}
