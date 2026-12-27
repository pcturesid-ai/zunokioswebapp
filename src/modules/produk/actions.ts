'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from '@/modules/transaksi/actions';

export async function createProdukBatchAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const nama = String(formData.get('nama') ?? '').trim();
  const kategori = String(formData.get('kategori') ?? '').trim();
  const operator = String(formData.get('operator') ?? '').trim() || null;
  const rowsRaw = String(formData.get('variantsJson') ?? '[]');

  if (!nama || !kategori) {
    return { error: 'Kategori dan Nama Produk wajib diisi.' };
  }

  let parsedRows: {
    varian: string;
    harga_jual: number;
    modal: number;
    kode_produk?: string;
    kode_vendor?: string;
  }[] = [];

  try {
    parsedRows = JSON.parse(rowsRaw);
  } catch {
    return { error: 'Format daftar varian tidak valid.' };
  }

  if (!Array.isArray(parsedRows) || parsedRows.length === 0) {
    return { error: 'Tambahkan minimal 1 varian produk.' };
  }

  const inserts = [];
  for (const row of parsedRows) {
    const varian = String(row.varian ?? '').trim();
    const hargaJual = Number(row.harga_jual ?? 0);
    const modal = Number(row.modal ?? 0);

    if (!varian || !Number.isFinite(hargaJual) || hargaJual <= 0) {
      return { error: 'Setiap varian wajib memiliki nama varian dan harga jual (> 0).' };
    }
    if (!Number.isFinite(modal) || modal < 0 || modal > hargaJual) {
      return {
        error: `Modal varian "${varian}" tidak boleh negatif atau lebih besar dari harga jual.`,
      };
    }

    inserts.push({
      nama,
      varian,
      kategori,
      operator,
      harga_jual: hargaJual,
      modal,
      kode_produk: row.kode_produk?.trim() || null,
      kode_vendor: row.kode_vendor?.trim() || null,
      aktif: true,
    });
  }

  const supabase = await createClient();
  const { error } = await supabase.from('produk').insert(inserts);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/kasir');
  return { success: `${inserts.length} varian "${nama}" berhasil disimpan.` };
}

export async function updateProdukAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const id = Number(formData.get('id'));
  const nama = String(formData.get('nama') ?? '').trim();
  const operator = String(formData.get('operator') ?? '').trim() || null;
  const varian = String(formData.get('varian') ?? '').trim() || null;
  const hargaJual = Number(formData.get('harga_jual') ?? 0);
  const modal = Number(formData.get('modal') ?? 0);
  const kodeProduk = String(formData.get('kode_produk') ?? '').trim() || null;

  if (!Number.isFinite(id) || !Number.isFinite(hargaJual) || hargaJual <= 0) {
    return { error: 'Harga jual wajib lebih dari 0.' };
  }
  if (modal < 0 || modal > hargaJual) {
    return { error: 'Modal tidak boleh negatif atau lebih besar dari harga jual.' };
  }

  const updatePayload: Record<string, unknown> = {
    varian,
    operator,
    harga_jual: hargaJual,
    modal,
    kode_produk: kodeProduk,
  };
  if (nama) {
    updatePayload.nama = nama;
  }

  const supabase = await createClient();
  const { error } = await supabase.from('produk').update(updatePayload).eq('id', id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/kasir');
  return { success: 'Varian berhasil diperbarui.' };
}

export async function toggleProdukAktifAction(id: number, aktif: boolean): Promise<void> {
  const supabase = await createClient();
  await supabase.from('produk').update({ aktif: !aktif }).eq('id', id);
  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/kasir');
}

export async function deleteProdukAction(id: number): Promise<void> {
  const supabase = await createClient();
  await supabase.from('produk').delete().eq('id', id);
  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/kasir');
}
