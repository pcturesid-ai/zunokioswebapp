'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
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
  const nomor = String(formData.get('nomor') ?? '').trim();
  const harga = Number(formData.get('harga') ?? 0);
  const modal = jenis === 'pengeluaran' ? 0 : Number(formData.get('modal') ?? 0);

  if (!tgl || !kategori || !Number.isFinite(harga) || harga <= 0) {
    return { error: 'Tanggal, kategori, dan nominal harga wajib diisi (> 0).' };
  }
  if (jenis === 'penjualan' && LAYANAN_PERLU_NOMOR.has(kategori) && !nomor) {
    return { error: `Nomor tujuan wajib diisi untuk layanan ${kategori}.` };
  }
  if (modal < 0 || modal > harga) {
    return { error: 'Modal tidak boleh negatif atau lebih besar dari harga.' };
  }

  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from('transaksi')
    .insert({
      tgl,
      jenis,
      kategori,
      ket,
      harga,
      modal,
      nomor: nomor || null,
    })
    .select('id,tgl,jenis,kategori,ket,harga,modal,nomor')
    .single();

  if (error || !row) {
    return { error: error?.message ?? 'Gagal menyimpan transaksi.' };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/kasir');
  revalidatePath('/dashboard/rekap');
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
    },
  };
}

export async function deleteTransaksiAction(id: number): Promise<void> {
  const supabase = await createClient();
  await supabase.from('transaksi').delete().eq('id', id);
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/rekap');
}
