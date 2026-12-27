'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from '@/modules/transaksi/actions';
import { DEFAULT_TARIF_TRANSFER } from './defaults';

function revalidateTransferPaths() {
  revalidatePath('/dashboard/tarif-transfer');
  revalidatePath('/dashboard/kasir');
  revalidatePath('/dashboard/billing');
}

export async function createTarifTransferAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const minNominal = Number(formData.get('min_nominal') ?? 0);
  const maxNominal = Number(formData.get('max_nominal') ?? 0);
  const tarifAdmin = Number(formData.get('tarif_admin') ?? 0);
  const modalAdmin = Number(formData.get('modal_admin') ?? 0);

  if (
    !Number.isFinite(minNominal) ||
    !Number.isFinite(maxNominal) ||
    !Number.isFinite(tarifAdmin) ||
    !Number.isFinite(modalAdmin) ||
    minNominal < 0 ||
    maxNominal < minNominal ||
    tarifAdmin < 0 ||
    modalAdmin < 0
  ) {
    return {
      error: 'Nominal min/maks dan tarif tidak valid (maks harus ≥ min).',
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from('tarif_transfer_bank').insert({
    min_nominal: minNominal,
    max_nominal: maxNominal,
    tarif_admin: tarifAdmin,
    modal_admin: modalAdmin,
  });

  if (error) {
    return { error: error.message };
  }

  revalidateTransferPaths();
  return { success: 'Rentang tarif transfer bank berhasil ditambahkan.' };
}

export async function updateTarifTransferAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const id = Number(formData.get('id') ?? 0);
  const minNominal = Number(formData.get('min_nominal') ?? 0);
  const maxNominal = Number(formData.get('max_nominal') ?? 0);
  const tarifAdmin = Number(formData.get('tarif_admin') ?? 0);
  const modalAdmin = Number(formData.get('modal_admin') ?? 0);

  if (
    !id ||
    !Number.isFinite(minNominal) ||
    !Number.isFinite(maxNominal) ||
    !Number.isFinite(tarifAdmin) ||
    !Number.isFinite(modalAdmin) ||
    minNominal < 0 ||
    maxNominal < minNominal ||
    tarifAdmin < 0 ||
    modalAdmin < 0
  ) {
    return { error: 'Data tarif tidak valid.' };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('tarif_transfer_bank')
    .update({
      min_nominal: minNominal,
      max_nominal: maxNominal,
      tarif_admin: tarifAdmin,
      modal_admin: modalAdmin,
    })
    .eq('id', id);

  if (error) {
    return { error: error.message };
  }

  revalidateTransferPaths();
  return { success: 'Tarif transfer bank diperbarui.' };
}

export async function deleteTarifTransferAction(id: number): Promise<void> {
  const supabase = await createClient();
  await supabase.from('tarif_transfer_bank').delete().eq('id', id);
  revalidateTransferPaths();
}

export async function seedDefaultTarifTransferAction(
  _prev?: ActionResult,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from('tarif_transfer_bank')
    .select('id', { count: 'exact', head: true });

  if (countError) {
    return { error: countError.message };
  }

  if ((count ?? 0) > 0) {
    return { success: 'Daftar tarif transfer bank sudah tersedia.' };
  }

  const { error } = await supabase
    .from('tarif_transfer_bank')
    .insert(DEFAULT_TARIF_TRANSFER);

  if (error) {
    return { error: error.message };
  }

  revalidateTransferPaths();
  return {
    success: `${DEFAULT_TARIF_TRANSFER.length} rentang tarif standar berhasil ditambahkan.`,
  };
}
