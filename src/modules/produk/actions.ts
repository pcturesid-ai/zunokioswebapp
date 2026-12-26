'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from '@/modules/transaksi/actions';

export async function createProdukAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const nama = String(formData.get('nama') ?? '').trim();
  const varian = String(formData.get('varian') ?? '').trim() || null;
  const kategori = String(formData.get('kategori') ?? '').trim();
  const operator = String(formData.get('operator') ?? '').trim() || null;
  const sub = String(formData.get('sub') ?? '').trim() || null;
  const hargaJual = Number(formData.get('harga_jual') ?? 0);
  const modal = Number(formData.get('modal') ?? 0);
  const kodeProduk = String(formData.get('kode_produk') ?? '').trim() || null;
  const kodeVendor = String(formData.get('kode_vendor') ?? '').trim() || null;

  if (!nama || !kategori || !Number.isFinite(hargaJual) || hargaJual <= 0) {
    return { error: 'Nama produk, kategori, dan harga jual wajib diisi (> 0).' };
  }
  if (modal < 0 || modal > hargaJual) {
    return { error: 'Modal tidak boleh negatif atau lebih besar dari harga jual.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('produk').insert({
    nama,
    varian,
    kategori,
    operator,
    sub,
    harga_jual: hargaJual,
    modal,
    kode_produk: kodeProduk,
    kode_vendor: kodeVendor,
    aktif: true,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/transaksi');
  return { success: 'Produk & varian berhasil ditambahkan.' };
}

export async function toggleProdukAktifAction(id: number, aktif: boolean): Promise<void> {
  const supabase = await createClient();
  await supabase.from('produk').update({ aktif: !aktif }).eq('id', id);
  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/transaksi');
}

export async function deleteProdukAction(id: number): Promise<void> {
  const supabase = await createClient();
  await supabase.from('produk').delete().eq('id', id);
  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/transaksi');
}
