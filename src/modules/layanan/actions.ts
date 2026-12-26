'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { LAYANAN_STANDAR } from './constants';
import { OPERATOR_STANDAR_SERPUL, normalizePrefixInput } from './operatorDetect';

export async function addLayananAction(formData: FormData): Promise<void> {
  const nama = String(formData.get('nama') ?? '').trim();
  if (!nama) return;
  const supabase = await createClient();
  await supabase.from('layanan').insert({ nama });
  revalidatePath('/dashboard/layanan');
  revalidatePath('/dashboard/produk');
}

export async function seedLayananStandarAction(): Promise<void> {
  const supabase = await createClient();
  const { data: existing } = await supabase.from('layanan').select('nama');
  const existingSet = new Set((existing ?? []).map((r) => r.nama as string));
  const missing = LAYANAN_STANDAR.filter((l) => !existingSet.has(l.nama)).map((l) => ({
    nama: l.nama,
  }));
  if (missing.length > 0) {
    await supabase.from('layanan').insert(missing);
  }
  revalidatePath('/dashboard/layanan');
  revalidatePath('/dashboard/produk');
}

export async function deleteLayananAction(id: number): Promise<void> {
  const supabase = await createClient();
  await supabase.from('layanan').delete().eq('id', id);
  revalidatePath('/dashboard/layanan');
  revalidatePath('/dashboard/produk');
}

export async function addOperatorAction(formData: FormData): Promise<void> {
  const nama = String(formData.get('nama') ?? '').trim();
  const prefix = normalizePrefixInput(String(formData.get('prefix') ?? ''));
  if (!nama) return;
  const supabase = await createClient();
  await supabase.from('operator').insert({ nama, prefix: prefix || null });
  revalidatePath('/dashboard/layanan');
  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/kasir');
}

export async function seedOperatorStandarAction(): Promise<void> {
  const supabase = await createClient();
  const { data: existing } = await supabase.from('operator').select('id,nama,prefix');
  const existingMap = new Map(
    (existing ?? []).map((r) => [(r.nama as string).toLowerCase(), r]),
  );

  const missing = OPERATOR_STANDAR_SERPUL.filter(
    (op) => !existingMap.has(op.nama.toLowerCase()),
  ).map((op) => ({
    nama: op.nama,
    prefix: op.prefix,
  }));

  if (missing.length > 0) {
    await supabase.from('operator').insert(missing);
  }

  // Isi prefix jika operator sudah ada tapi prefix masih kosong
  for (const op of OPERATOR_STANDAR_SERPUL) {
    const found = existingMap.get(op.nama.toLowerCase());
    if (found && !found.prefix) {
      await supabase.from('operator').update({ prefix: op.prefix }).eq('id', found.id);
    }
  }

  revalidatePath('/dashboard/layanan');
  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/kasir');
}

export async function updateOperatorPrefixAction(formData: FormData): Promise<void> {
  const id = Number(formData.get('id'));
  const prefix = normalizePrefixInput(String(formData.get('prefix') ?? ''));
  if (!Number.isFinite(id)) return;
  const supabase = await createClient();
  await supabase.from('operator').update({ prefix: prefix || null }).eq('id', id);
  revalidatePath('/dashboard/layanan');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/kasir');
}

export async function deleteOperatorAction(id: number): Promise<void> {
  const supabase = await createClient();
  await supabase.from('operator').delete().eq('id', id);
  revalidatePath('/dashboard/layanan');
  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/kasir');
}
