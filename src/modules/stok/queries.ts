import { createClient } from '@/lib/supabase/server';
import type {
  JenisKodeStok,
  StatusStokUnit,
  StokUnit,
  StokUnitProdukInfo,
} from './types';

function mapStokRow(row: Record<string, unknown>): StokUnit {
  const rel = row.produk as
    | Record<string, unknown>
    | Record<string, unknown>[]
    | null
    | undefined;
  const prodObj = Array.isArray(rel) ? rel[0] : rel;

  const produk: StokUnitProdukInfo | null = prodObj
    ? {
        id: Number(prodObj.id),
        nama: String(prodObj.nama ?? ''),
        varian: prodObj.varian == null ? null : String(prodObj.varian),
        kategori: String(prodObj.kategori ?? ''),
        operator: prodObj.operator == null ? null : String(prodObj.operator),
        harga_jual: Number(prodObj.harga_jual ?? 0),
        modal: Number(prodObj.modal ?? 0),
      }
    : null;

  return {
    id: Number(row.id),
    user_id: String(row.user_id),
    produk_id: Number(row.produk_id),
    kode_sn: String(row.kode_sn),
    jenis_kode: (row.jenis_kode as JenisKodeStok) ?? 'sn_voucher',
    status: (row.status as StatusStokUnit) ?? 'ready',
    modal_unit: Number(row.modal_unit ?? 0),
    harga_jual_unit:
      row.harga_jual_unit == null ? null : Number(row.harga_jual_unit),
    catatan: String(row.catatan ?? ''),
    injected_at: row.injected_at ? String(row.injected_at) : null,
    sold_at: row.sold_at ? String(row.sold_at) : null,
    transaksi_id: row.transaksi_id == null ? null : Number(row.transaksi_id),
    created_at: String(row.created_at),
    produk,
  };
}

const STOK_SELECT =
  'id,user_id,produk_id,kode_sn,jenis_kode,status,modal_unit,harga_jual_unit,catatan,injected_at,sold_at,transaksi_id,created_at,produk(id,nama,varian,kategori,operator,harga_jual,modal)';

export async function getStokUnitList(): Promise<StokUnit[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('stok_unit')
      .select(STOK_SELECT)
      .order('created_at', { ascending: false })
      .limit(1000);

    if (error || !data) return [];
    return data.map((r) => mapStokRow(r as unknown as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function getAvailableStokUnits(): Promise<StokUnit[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('stok_unit')
      .select(STOK_SELECT)
      .in('status', ['ready', 'blank'])
      .order('created_at', { ascending: false })
      .limit(1000);

    if (error || !data) return [];
    return data.map((r) => mapStokRow(r as unknown as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function getStokSummaryByProduk(): Promise<
  Record<number, { ready: number; blank: number }>
> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('stok_unit')
      .select('produk_id,status')
      .in('status', ['ready', 'blank']);

    if (error || !data) return {};

    const summary: Record<number, { ready: number; blank: number }> = {};
    for (const row of data) {
      const pid = Number(row.produk_id);
      if (!summary[pid]) {
        summary[pid] = { ready: 0, blank: 0 };
      }
      if (row.status === 'ready') {
        summary[pid].ready += 1;
      } else if (row.status === 'blank') {
        summary[pid].blank += 1;
      }
    }
    return summary;
  } catch {
    return {};
  }
}
