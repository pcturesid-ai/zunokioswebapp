'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { checkKiosWriteAllowed } from '@/lib/auth/writeGuard';
import { todayIso } from '@/lib/format';
import type { TipeDompet } from './types';

export interface DompetActionResult {
  error?: string;
  success?: string;
}

const VALID_TIPE = new Set<TipeDompet>(['tunai', 'server', 'bank', 'ewallet']);

function revalidateDompetPaths() {
  revalidatePath('/dashboard/dompet');
  revalidatePath('/dashboard/kasir');
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/transaksi');
}

export async function createDompetAction(
  _prev: DompetActionResult,
  formData: FormData,
): Promise<DompetActionResult> {
  const nama = String(formData.get('nama') ?? '').trim();
  const tipeRaw = String(formData.get('tipe') ?? 'server') as TipeDompet;
  const saldoAwalRaw = String(formData.get('saldo_awal') ?? '0').trim();
  const isDefaultModal = formData.get('is_default_modal') === 'on';
  const isDefaultTerima = formData.get('is_default_terima') === 'on';

  if (!nama || nama.length > 50) {
    return { error: 'Nama dompet wajib diisi (maks 50 karakter).' };
  }
  const tipe: TipeDompet = VALID_TIPE.has(tipeRaw) ? tipeRaw : 'server';
  const saldoAwal = saldoAwalRaw === '' ? 0 : Number(saldoAwalRaw);
  if (!Number.isFinite(saldoAwal)) {
    return { error: 'Saldo awal harus berupa angka yang valid.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesi login telah berakhir.' };
  const denied = await checkKiosWriteAllowed(supabase, user.id);
  if (denied) return { error: denied };

  if (isDefaultModal) {
    await supabase
      .from('dompet')
      .update({ is_default_modal: false })
      .eq('is_default_modal', true);
  }
  if (isDefaultTerima) {
    await supabase
      .from('dompet')
      .update({ is_default_terima: false })
      .eq('is_default_terima', true);
  }

  const { data: created, error } = await supabase
    .from('dompet')
    .insert({
      nama,
      tipe,
      saldo: saldoAwal,
      is_default_modal: isDefaultModal,
      is_default_terima: isDefaultTerima,
      aktif: true,
      urutan: 10,
    })
    .select('id')
    .single();

  if (error || !created) {
    if (error?.code === '23505') {
      return { error: `Dompet dengan nama "${nama}" sudah ada.` };
    }
    return { error: error?.message ?? 'Gagal membuat dompet baru.' };
  }

  if (saldoAwal !== 0) {
    await supabase.from('dompet_mutasi').insert({
      tgl: todayIso(),
      jenis: saldoAwal > 0 ? 'tambah_modal' : 'penyesuaian',
      ke_dompet_id: saldoAwal > 0 ? Number(created.id) : null,
      dari_dompet_id: saldoAwal < 0 ? Number(created.id) : null,
      nominal: Math.abs(saldoAwal),
      biaya_admin: 0,
      ket: `Saldo awal dompet ${nama}`.slice(0, 120),
    });
  }

  revalidateDompetPaths();
  return { success: `Dompet "${nama}" berhasil ditambahkan.` };
}

export async function updateDompetAction(
  _prev: DompetActionResult,
  formData: FormData,
): Promise<DompetActionResult> {
  const id = Number(formData.get('id'));
  const nama = String(formData.get('nama') ?? '').trim();
  const tipeRaw = String(formData.get('tipe') ?? 'server') as TipeDompet;
  const aktif = formData.get('aktif') === 'on';
  const isDefaultModal = formData.get('is_default_modal') === 'on';
  const isDefaultTerima = formData.get('is_default_terima') === 'on';

  if (!Number.isInteger(id) || id <= 0) {
    return { error: 'ID dompet tidak valid.' };
  }
  if (!nama || nama.length > 50) {
    return { error: 'Nama dompet wajib diisi (maks 50 karakter).' };
  }
  const tipe: TipeDompet = VALID_TIPE.has(tipeRaw) ? tipeRaw : 'server';

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesi login telah berakhir.' };
  const denied = await checkKiosWriteAllowed(supabase, user.id);
  if (denied) return { error: denied };

  if (isDefaultModal) {
    await supabase
      .from('dompet')
      .update({ is_default_modal: false })
      .neq('id', id)
      .eq('is_default_modal', true);
  }
  if (isDefaultTerima) {
    await supabase
      .from('dompet')
      .update({ is_default_terima: false })
      .neq('id', id)
      .eq('is_default_terima', true);
  }

  const { error } = await supabase
    .from('dompet')
    .update({
      nama,
      tipe,
      aktif,
      is_default_modal: isDefaultModal,
      is_default_terima: isDefaultTerima,
    })
    .eq('id', id);

  if (error) {
    if (error.code === '23505') {
      return { error: `Dompet dengan nama "${nama}" sudah ada.` };
    }
    return { error: error.message };
  }

  revalidateDompetPaths();
  return { success: `Dompet "${nama}" diperbarui.` };
}

export async function deleteDompetAction(id: number): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const denied = await checkKiosWriteAllowed(supabase, user.id);
  if (denied) return;

  await supabase.from('dompet').delete().eq('id', id);
  revalidateDompetPaths();
}

export async function transferDompetAction(
  _prev: DompetActionResult,
  formData: FormData,
): Promise<DompetActionResult> {
  const dariId = Number(formData.get('dari_dompet_id'));
  const keId = Number(formData.get('ke_dompet_id'));
  const nominal = Number(formData.get('nominal') ?? 0);
  const biayaAdmin = Number(formData.get('biaya_admin') ?? 0);
  const tgl = String(formData.get('tgl') ?? '').trim() || todayIso();
  const ket = String(formData.get('ket') ?? '').trim().slice(0, 120);

  if (!Number.isInteger(dariId) || dariId <= 0 || !Number.isInteger(keId) || keId <= 0) {
    return { error: 'Pilih dompet asal dan dompet tujuan.' };
  }
  if (dariId === keId) {
    return { error: 'Dompet asal dan tujuan tidak boleh sama.' };
  }
  if (!Number.isFinite(nominal) || nominal <= 0) {
    return { error: 'Nominal pindah saldo wajib lebih dari 0.' };
  }
  if (!Number.isFinite(biayaAdmin) || biayaAdmin < 0) {
    return { error: 'Biaya admin tidak boleh negatif.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesi login telah berakhir.' };
  const denied = await checkKiosWriteAllowed(supabase, user.id);
  if (denied) return { error: denied };

  const totalKeluar = nominal + biayaAdmin;
  const { error: decErr } = await supabase.rpc('adjust_dompet_saldo', {
    p_dompet_id: dariId,
    p_delta: -totalKeluar,
  });
  if (decErr) return { error: decErr.message };

  const { error: incErr } = await supabase.rpc('adjust_dompet_saldo', {
    p_dompet_id: keId,
    p_delta: nominal,
  });
  if (incErr) {
    // Rollback dompet asal
    await supabase.rpc('adjust_dompet_saldo', {
      p_dompet_id: dariId,
      p_delta: totalKeluar,
    });
    return { error: incErr.message };
  }

  await supabase.from('dompet_mutasi').insert({
    tgl,
    jenis: 'pindah_saldo',
    dari_dompet_id: dariId,
    ke_dompet_id: keId,
    nominal,
    biaya_admin: biayaAdmin,
    ket: ket || 'Pindah / top-up saldo antar-dompet',
  });

  revalidateDompetPaths();
  return { success: 'Pindah saldo antar-dompet berhasil dicatat.' };
}

export async function adjustSaldoDompetAction(
  _prev: DompetActionResult,
  formData: FormData,
): Promise<DompetActionResult> {
  const dompetId = Number(formData.get('dompet_id'));
  const mode = String(formData.get('mode') ?? 'tambah_modal');
  const nilaiRaw = String(formData.get('nilai') ?? '').trim();
  const tgl = String(formData.get('tgl') ?? '').trim() || todayIso();
  const ket = String(formData.get('ket') ?? '').trim().slice(0, 120);

  if (!Number.isInteger(dompetId) || dompetId <= 0) {
    return { error: 'Pilih dompet terlebih dahulu.' };
  }
  const nilai = Number(nilaiRaw);
  if (nilaiRaw === '' || !Number.isFinite(nilai)) {
    return { error: 'Nominal harus berupa angka yang valid.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesi login telah berakhir.' };
  const denied = await checkKiosWriteAllowed(supabase, user.id);
  if (denied) return { error: denied };

  const { data: dompetRow, error: fetchErr } = await supabase
    .from('dompet')
    .select('id,nama,saldo')
    .eq('id', dompetId)
    .maybeSingle();

  if (fetchErr || !dompetRow) {
    return { error: 'Dompet tidak ditemukan.' };
  }

  const currentSaldo = Number(dompetRow.saldo ?? 0);
  let delta = 0;
  let jenisMutasi: 'tambah_modal' | 'tarik_pribadi' | 'penyesuaian' = 'penyesuaian';

  if (mode === 'tambah_modal') {
    if (nilai <= 0) return { error: 'Nominal tambah modal harus lebih dari 0.' };
    delta = nilai;
    jenisMutasi = 'tambah_modal';
  } else if (mode === 'tarik_pribadi') {
    if (nilai <= 0) return { error: 'Nominal tarik pribadi harus lebih dari 0.' };
    delta = -nilai;
    jenisMutasi = 'tarik_pribadi';
  } else {
    // Opname: samakan dengan saldo nyata
    delta = nilai - currentSaldo;
    jenisMutasi = 'penyesuaian';
    if (delta === 0) {
      return { success: `Saldo ${dompetRow.nama} sudah sesuai (selisih Rp 0).` };
    }
  }

  const { error: updErr } = await supabase.rpc('adjust_dompet_saldo', {
    p_dompet_id: dompetId,
    p_delta: delta,
  });
  if (updErr) return { error: updErr.message };

  await supabase.from('dompet_mutasi').insert({
    tgl,
    jenis: jenisMutasi,
    dari_dompet_id: delta < 0 ? dompetId : null,
    ke_dompet_id: delta > 0 ? dompetId : null,
    nominal: Math.abs(delta),
    biaya_admin: 0,
    ket:
      ket ||
      (mode === 'penyesuaian'
        ? `Opname: ${currentSaldo.toLocaleString('id-ID')} → ${nilai.toLocaleString('id-ID')}`
        : mode === 'tambah_modal'
          ? 'Suntik modal konter'
          : 'Tarik dana pribadi'),
  });

  revalidateDompetPaths();
  return {
    success:
      mode === 'penyesuaian'
        ? `Saldo ${dompetRow.nama} disamakan ke Rp ${nilai.toLocaleString('id-ID')}.`
        : mode === 'tambah_modal'
          ? `Modal ${dompetRow.nama} ditambah Rp ${nilai.toLocaleString('id-ID')}.`
          : `Tarik pribadi dari ${dompetRow.nama} Rp ${nilai.toLocaleString('id-ID')}.`,
  };
}
