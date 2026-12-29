import { createClient } from '@/lib/supabase/server';
import {
  DOMPET_STANDAR,
  type Dompet,
  type DompetMutasi,
  type JenisMutasiDompet,
  type TipeDompet,
} from './types';

function mapDompet(row: Record<string, unknown>): Dompet {
  return {
    id: Number(row.id),
    user_id: String(row.user_id),
    nama: String(row.nama),
    tipe: (row.tipe as TipeDompet) ?? 'server',
    saldo: Number(row.saldo ?? 0),
    is_default_terima: Boolean(row.is_default_terima),
    is_default_modal: Boolean(row.is_default_modal),
    aktif: Boolean(row.aktif),
    urutan: Number(row.urutan ?? 0),
    created_at: String(row.created_at),
  };
}

export async function getOrSeedDompetList(): Promise<Dompet[]> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('dompet')
      .select('id,user_id,nama,tipe,saldo,is_default_terima,is_default_modal,aktif,urutan,created_at')
      .order('urutan', { ascending: true })
      .order('id', { ascending: true });

    if (error) return [];
    if (data && data.length > 0) {
      return data.map((r) => mapDompet(r as unknown as Record<string, unknown>));
    }

    // Seed dompet standar sekali saja untuk user yang belum memiliki dompet
    const inserts = DOMPET_STANDAR.map((preset) => ({
      nama: preset.nama,
      tipe: preset.tipe,
      saldo: 0,
      is_default_terima: preset.is_default_terima,
      is_default_modal: preset.is_default_modal,
      aktif: true,
      urutan: preset.urutan,
    }));

    const { data: seeded, error: seedError } = await supabase
      .from('dompet')
      .insert(inserts)
      .select('id,user_id,nama,tipe,saldo,is_default_terima,is_default_modal,aktif,urutan,created_at');

    if (seedError || !seeded) {
      // Handle race condition jika 2 request bersamaan baru saja melakukan seed
      const { data: retryData } = await supabase
        .from('dompet')
        .select('id,user_id,nama,tipe,saldo,is_default_terima,is_default_modal,aktif,urutan,created_at')
        .order('urutan', { ascending: true })
        .order('id', { ascending: true });
      return (retryData ?? []).map((r) =>
        mapDompet(r as unknown as Record<string, unknown>),
      );
    }

    return seeded
      .map((r) => mapDompet(r as unknown as Record<string, unknown>))
      .sort((a, b) => a.urutan - b.urutan || a.id - b.id);
  } catch {
    return [];
  }
}

export async function getDompetMutasiList(limit = 100): Promise<DompetMutasi[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('dompet_mutasi')
      .select(
        'id,user_id,tgl,jenis,dari_dompet_id,ke_dompet_id,nominal,biaya_admin,transaksi_id,kode_nota,ket,created_at,dari:dompet!dompet_mutasi_dari_dompet_id_fkey(nama),ke:dompet!dompet_mutasi_ke_dompet_id_fkey(nama)',
      )
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return data.map((row) => {
      const r = row as unknown as Record<string, unknown>;
      const dariRel = r.dari as { nama?: string } | { nama?: string }[] | null;
      const keRel = r.ke as { nama?: string } | { nama?: string }[] | null;
      const dariObj = Array.isArray(dariRel) ? dariRel[0] : dariRel;
      const keObj = Array.isArray(keRel) ? keRel[0] : keRel;

      return {
        id: Number(r.id),
        user_id: String(r.user_id),
        tgl: String(r.tgl),
        jenis: r.jenis as JenisMutasiDompet,
        dari_dompet_id: r.dari_dompet_id == null ? null : Number(r.dari_dompet_id),
        ke_dompet_id: r.ke_dompet_id == null ? null : Number(r.ke_dompet_id),
        nominal: Number(r.nominal ?? 0),
        biaya_admin: Number(r.biaya_admin ?? 0),
        transaksi_id: r.transaksi_id == null ? null : Number(r.transaksi_id),
        kode_nota: r.kode_nota == null ? null : String(r.kode_nota),
        ket: String(r.ket ?? ''),
        created_at: String(r.created_at),
        dari_dompet: dariObj?.nama ? { nama: String(dariObj.nama) } : null,
        ke_dompet: keObj?.nama ? { nama: String(keObj.nama) } : null,
      };
    });
  } catch {
    return [];
  }
}
