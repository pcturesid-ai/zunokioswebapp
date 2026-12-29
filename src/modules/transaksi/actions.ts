'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { checkKiosWriteAllowed } from '@/lib/auth/writeGuard';
import { LAYANAN_PERLU_NOMOR } from '@/modules/layanan/constants';
import type { JenisTransaksi } from './types';

export interface ActionResult {
  error?: string;
  success?: string;
  saved?: {
    id: number;
    tgl: string;
    jenis: JenisTransaksi;
    kategori: string;
    ket: string;
    harga: number;
    modal: number;
    nomor: string | null;
    stokUnitId?: number | null;
  };
}

export async function createTransaksiAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const tgl = String(formData.get('tgl') ?? '').trim();
  const jenis = String(formData.get('jenis') ?? 'penjualan') as JenisTransaksi;
  const kategori = String(formData.get('kategori') ?? '').trim();
  const ket = String(formData.get('ket') ?? '').trim();
  const nomorRaw = String(formData.get('nomor') ?? '').trim();
  const stokUnitIdRaw = String(formData.get('stok_unit_id') ?? '').trim();
  const stokUnitId = stokUnitIdRaw ? Number(stokUnitIdRaw) : 0;
  const harga = Number(formData.get('harga') ?? 0);
  const modal = jenis === 'pengeluaran' ? 0 : Number(formData.get('modal') ?? 0);

  if (!tgl || !kategori || !Number.isFinite(harga) || harga <= 0) {
    return { error: 'Tanggal, kategori, dan nominal harga wajib diisi (> 0).' };
  }
  if (nomorRaw.length > 60) {
    return { error: 'Nomor tujuan / SN / IMEI maksimal 60 karakter.' };
  }
  if (
    jenis === 'penjualan' &&
    LAYANAN_PERLU_NOMOR.has(kategori) &&
    !nomorRaw &&
    !(stokUnitId > 0)
  ) {
    return { error: `Nomor tujuan wajib diisi untuk layanan ${kategori}.` };
  }
  if (modal < 0 || modal > harga) {
    return { error: 'Modal tidak boleh negatif atau lebih besar dari harga.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const deniedMsg = await checkKiosWriteAllowed(supabase, user.id);
    if (deniedMsg) {
      return { error: deniedMsg };
    }
  }

  let matchedStokSn: string | null = null;
  const shouldConsumeStok = jenis === 'penjualan' && Number.isInteger(stokUnitId) && stokUnitId > 0;

  if (shouldConsumeStok) {
    const { data: stokRow, error: stokErr } = await supabase
      .from('stok_unit')
      .select('id,kode_sn,status')
      .eq('id', stokUnitId)
      .maybeSingle();

    if (stokErr || !stokRow || stokRow.status !== 'ready') {
      return { error: 'Stok SN/IMEI tersebut sudah terjual atau tidak tersedia.' };
    }
    matchedStokSn = String(stokRow.kode_sn);
  }

  const finalNomor = nomorRaw || matchedStokSn || null;

  const { data: row, error } = await supabase
    .from('transaksi')
    .insert({
      tgl,
      jenis,
      kategori,
      ket,
      harga,
      modal,
      nomor: finalNomor,
    })
    .select('id,tgl,jenis,kategori,ket,harga,modal,nomor')
    .single();

  if (error || !row) {
    return { error: error?.message ?? 'Gagal menyimpan transaksi.' };
  }

  if (shouldConsumeStok) {
    const { data: updatedStok, error: consumeErr } = await supabase
      .from('stok_unit')
      .update({
        status: 'sold',
        sold_at: new Date().toISOString(),
        transaksi_id: Number(row.id),
      })
      .eq('id', stokUnitId)
      .eq('status', 'ready')
      .select('id')
      .maybeSingle();

    if (consumeErr || !updatedStok) {
      // Rollback transaksi agar tidak tercatat ganda bila unit SN/IMEI baru saja terjual
      await supabase.from('transaksi').delete().eq('id', Number(row.id));
      return { error: 'Stok SN/IMEI baru saja terjual di transaksi lain.' };
    }
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/kasir');
  revalidatePath('/dashboard/rekap');
  if (shouldConsumeStok) {
    revalidatePath('/dashboard/stok-voucher');
    revalidatePath('/dashboard/produk');
  }

  return {
    success: 'Transaksi berhasil dicatat.',
    saved: {
      id: Number(row.id),
      tgl: String(row.tgl),
      jenis: row.jenis as JenisTransaksi,
      kategori: String(row.kategori),
      ket: String(row.ket ?? ''),
      harga: Number(row.harga),
      modal: Number(row.modal),
      nomor: row.nomor ? String(row.nomor) : null,
      stokUnitId: shouldConsumeStok ? stokUnitId : null,
    },
  };
}

export async function deleteTransaksiAction(id: number): Promise<void> {
  const supabase = await createClient();
  // Kembalikan stok SN/IMEI yang terhubung ke transaksi ini menjadi 'ready'
  await supabase
    .from('stok_unit')
    .update({ status: 'ready', sold_at: null, transaksi_id: null })
    .eq('transaksi_id', id);

  await supabase.from('transaksi').delete().eq('id', id);
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/rekap');
  revalidatePath('/dashboard/stok-voucher');
  revalidatePath('/dashboard/produk');
}
