import { createClient } from '@/lib/supabase/server';
import type { Transaksi } from './types';

function extractName(rel: unknown): string | null {
  if (!rel) return null;
  const obj = Array.isArray(rel) ? rel[0] : rel;
  if (obj && typeof obj === 'object' && 'nama' in obj) {
    const val = (obj as { nama?: unknown }).nama;
    return val == null ? null : String(val);
  }
  return null;
}

export async function getTransaksiList(limit = 200): Promise<Transaksi[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('transaksi')
      .select(
        'id,user_id,tgl,jenis,kategori,ket,harga,modal,contoh,nomor,kode_nota,nama_pelanggan,dompet_modal_id,dompet_terima_id,created_at,dompet_modal:dompet!transaksi_dompet_modal_id_fkey(nama),dompet_terima:dompet!transaksi_dompet_terima_id_fkey(nama)',
      )
      .order('tgl', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit);

    if (error || !data) {
      // Fallback bila query relasi belum tersedia
      const fallback = await supabase
        .from('transaksi')
        .select('id,user_id,tgl,jenis,kategori,ket,harga,modal,contoh,nomor,created_at')
        .order('tgl', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit);
      if (fallback.error || !fallback.data) return [];
      return fallback.data.map((r) => ({
        ...r,
        harga: Number(r.harga),
        modal: Number(r.modal),
      })) as Transaksi[];
    }

    return data.map((row) => {
      const r = row as unknown as Record<string, unknown>;
      return {
        id: Number(r.id),
        user_id: String(r.user_id),
        tgl: String(r.tgl),
        jenis: r.jenis as Transaksi['jenis'],
        kategori: String(r.kategori),
        ket: String(r.ket ?? ''),
        harga: Number(r.harga),
        modal: Number(r.modal),
        contoh: Boolean(r.contoh),
        nomor: r.nomor == null ? null : String(r.nomor),
        kode_nota: r.kode_nota == null ? null : String(r.kode_nota),
        nama_pelanggan: r.nama_pelanggan == null ? null : String(r.nama_pelanggan),
        dompet_modal_id: r.dompet_modal_id == null ? null : Number(r.dompet_modal_id),
        dompet_terima_id: r.dompet_terima_id == null ? null : Number(r.dompet_terima_id),
        dompet_modal_nama: extractName(r.dompet_modal),
        dompet_terima_nama: extractName(r.dompet_terima),
        created_at: String(r.created_at),
      };
    });
  } catch {
    return [];
  }
}
