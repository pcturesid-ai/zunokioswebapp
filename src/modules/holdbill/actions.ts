'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { checkKiosWriteAllowed } from '@/lib/auth/writeGuard';
import type { NotaCartItem } from './types';

export interface HoldBillActionResult {
  error?: string;
  success?: string;
  savedId?: number;
}

export async function saveHoldBillAction(
  _prev: HoldBillActionResult,
  formData: FormData,
): Promise<HoldBillActionResult> {
  const holdBillIdRaw = String(formData.get('hold_bill_id') ?? '').trim();
  const holdBillId = holdBillIdRaw ? Number(holdBillIdRaw) : null;
  const namaPelanggan = String(formData.get('nama_pelanggan') ?? '').trim();
  const catatan = String(formData.get('catatan') ?? '').trim().slice(0, 120);
  const itemsRaw = String(formData.get('items_json') ?? '[]');

  if (!namaPelanggan || namaPelanggan.length > 60) {
    return { error: 'Isi nama pelanggan / label nota (maks 60 karakter).' };
  }

  let items: NotaCartItem[] = [];
  try {
    const parsed = JSON.parse(itemsRaw);
    if (Array.isArray(parsed)) {
      items = parsed as NotaCartItem[];
    }
  } catch {
    return { error: 'Format item nota tidak valid.' };
  }

  if (items.length === 0) {
    return { error: 'Tambahkan minimal 1 item sebelum menahan nota.' };
  }
  if (items.length > 30) {
    return { error: 'Maksimal 30 item dalam satu nota.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesi login telah berakhir.' };
  const denied = await checkKiosWriteAllowed(supabase, user.id);
  if (denied) return { error: denied };

  const nowIso = new Date().toISOString();

  if (holdBillId && Number.isInteger(holdBillId) && holdBillId > 0) {
    const { data, error } = await supabase
      .from('hold_bills')
      .update({
        nama_pelanggan: namaPelanggan,
        catatan,
        items,
        updated_at: nowIso,
      })
      .eq('id', holdBillId)
      .select('id')
      .maybeSingle();

    if (error) return { error: error.message };
    if (data) {
      revalidatePath('/dashboard/kasir');
      return {
        success: `Nota "${namaPelanggan}" diperbarui & ditahan.`,
        savedId: Number(data.id),
      };
    }
  }

  const { data: inserted, error } = await supabase
    .from('hold_bills')
    .insert({
      nama_pelanggan: namaPelanggan,
      catatan,
      items,
      updated_at: nowIso,
    })
    .select('id')
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? 'Gagal menyimpan Hold Bill.' };
  }

  revalidatePath('/dashboard/kasir');
  return {
    success: `Nota "${namaPelanggan}" berhasil ditahan (Hold Bill).`,
    savedId: Number(inserted.id),
  };
}

export async function deleteHoldBillAction(id: number): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const denied = await checkKiosWriteAllowed(supabase, user.id);
  if (denied) return;

  await supabase.from('hold_bills').delete().eq('id', id);
  revalidatePath('/dashboard/kasir');
}
