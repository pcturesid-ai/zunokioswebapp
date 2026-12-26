'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { LAYANAN_STANDAR } from './constants';

export async function addLayananAction(formData: FormData): Promise<void> {
  const nama = String(formData.get('nama') ?? '').trim();
  if (!nama) return;
  const supabase = await createClient();
  await supabase.from('layanan').insert({ nama });
  revalidatePath('/dashboard/layanan');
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
}

export async function deleteLayananAction(id: number): Promise<void> {
  const supabase = await createClient();
  await supabase.from('layanan').delete().eq('id', id);
  revalidatePath('/dashboard/layanan');
}

export async function addOperatorAction(formData: FormData): Promise<void> {
  const nama = String(formData.get('nama') ?? '').trim();
  if (!nama) return;
  const supabase = await createClient();
  await supabase.from('operator').insert({ nama });
  revalidatePath('/dashboard/layanan');
}

export async function deleteOperatorAction(id: number): Promise<void> {
  const supabase = await createClient();
  await supabase.from('operator').delete().eq('id', id);
  revalidatePath('/dashboard/layanan');
}
