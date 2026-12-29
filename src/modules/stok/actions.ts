'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { checkKiosWriteAllowed } from '@/lib/auth/writeGuard';
import { todayIso } from '@/lib/format';
import { generateSerialRange, parseBulkSerialCodes } from './serialRange';
import type { JenisKodeStok, StatusStokUnit } from './types';

export interface StokActionResult {
  error?: string;
  success?: string;
  addedCount?: number;
  skippedDuplicates?: string[];
}

const VALID_JENIS = new Set<JenisKodeStok>(['sn_voucher', 'kartu_perdana', 'imei']);
const VALID_INITIAL_STATUS = new Set<StatusStokUnit>(['blank', 'ready']);

function revalidateStokPaths() {
  revalidatePath('/dashboard/stok-voucher');
  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/kasir');
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/rekap');
}

export async function addStokBatchAction(
  _prev: StokActionResult,
  formData: FormData,
): Promise<StokActionResult> {
  const mode = String(formData.get('mode') ?? 'list');
  const produkId = Number(formData.get('produk_id'));
  const jenisRaw = String(formData.get('jenis_kode') ?? 'sn_voucher') as JenisKodeStok;
  const statusRaw = String(formData.get('status') ?? 'ready') as StatusStokUnit;
  const modalInputRaw = String(formData.get('modal_unit') ?? '').trim();
  const hargaJualInputRaw = String(formData.get('harga_jual_unit') ?? '').trim();
  const catatan = String(formData.get('catatan') ?? '').trim().slice(0, 120);
  const catatPengeluaran = formData.get('catat_pengeluaran') === 'on';
  const tgl = String(formData.get('tgl') ?? '').trim() || todayIso();

  if (!Number.isFinite(produkId) || produkId <= 0) {
    return { error: 'Pilih produk/varian terlebih dahulu.' };
  }
  const jenisKode: JenisKodeStok = VALID_JENIS.has(jenisRaw) ? jenisRaw : 'sn_voucher';
  const status: StatusStokUnit = VALID_INITIAL_STATUS.has(statusRaw) ? statusRaw : 'ready';

  let codes: string[] = [];
  if (mode === 'range') {
    const snAwal = String(formData.get('sn_awal') ?? '').trim();
    const snAkhir = String(formData.get('sn_akhir') ?? '').trim();
    const generated = generateSerialRange(snAwal, snAkhir, 500);
    if (generated.error || !generated.codes) {
      return { error: generated.error ?? 'Rentang nomor seri tidak valid.' };
    }
    codes = generated.codes;
  } else {
    const rawList = String(formData.get('codes_raw') ?? '');
    codes = parseBulkSerialCodes(rawList, 500);
    if (codes.length === 0) {
      return { error: 'Masukkan atau scan minimal 1 kode SN / barcode / IMEI.' };
    }
  }

  for (const code of codes) {
    if (code.length < 3 || code.length > 50) {
      return { error: `Kode "${code}" harus memiliki panjang 3–50 karakter.` };
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: 'Sesi login telah berakhir. Silakan masuk kembali.' };
  }

  const deniedMsg = await checkKiosWriteAllowed(supabase, user.id);
  if (deniedMsg) {
    return { error: deniedMsg };
  }

  const { data: produkRow, error: produkError } = await supabase
    .from('produk')
    .select('id,nama,varian,modal,harga_jual')
    .eq('id', produkId)
    .maybeSingle();

  if (produkError || !produkRow) {
    return { error: 'Produk tidak ditemukan atau tidak dapat diakses.' };
  }

  const modalUnit =
    modalInputRaw === '' ? Number(produkRow.modal ?? 0) : Number(modalInputRaw);
  if (!Number.isFinite(modalUnit) || modalUnit < 0) {
    return { error: 'Modal per unit tidak boleh negatif.' };
  }

  let hargaJualUnit: number | null = null;
  if (hargaJualInputRaw !== '') {
    const parsedHarga = Number(hargaJualInputRaw);
    if (!Number.isFinite(parsedHarga) || parsedHarga <= 0) {
      return { error: 'Harga jual khusus per unit harus lebih dari 0.' };
    }
    if (modalUnit > parsedHarga) {
      return { error: 'Modal per unit tidak boleh melebihi harga jual khusus.' };
    }
    hargaJualUnit = parsedHarga;
  }

  // Cek kode duplikat milik user agar pesan error rapi & ramah
  const { data: existingRows, error: checkErr } = await supabase
    .from('stok_unit')
    .select('kode_sn')
    .in('kode_sn', codes);

  if (checkErr) {
    return { error: checkErr.message };
  }

  const existingSet = new Set(
    (existingRows ?? []).map((r) => String(r.kode_sn).toLowerCase()),
  );
  const skippedDuplicates = codes.filter((c) => existingSet.has(c.toLowerCase()));
  const newCodes = codes.filter((c) => !existingSet.has(c.toLowerCase()));

  if (newCodes.length === 0) {
    return {
      error: `Semua kode (${codes.length} pcs) sudah terdaftar di stok sebelumnya.`,
      skippedDuplicates,
    };
  }

  const nowIso = new Date().toISOString();
  const payload = newCodes.map((kode_sn) => ({
    produk_id: produkId,
    kode_sn,
    jenis_kode: jenisKode,
    status,
    modal_unit: modalUnit,
    harga_jual_unit: hargaJualUnit,
    catatan,
    injected_at: status === 'ready' ? nowIso : null,
  }));

  const { error: insertErr } = await supabase.from('stok_unit').insert(payload);
  if (insertErr) {
    if (insertErr.code === '23505') {
      return { error: 'Ada nomor SN / IMEI yang sudah terdaftar di stok Anda.' };
    }
    return { error: insertErr.message };
  }

  const produkLabel = produkRow.varian
    ? `${produkRow.nama} ${produkRow.varian}`
    : String(produkRow.nama);
  const totalModal = newCodes.length * modalUnit;

  let expenseNote = '';
  if (catatPengeluaran && totalModal > 0) {
    const ketPengeluaran = `Stok ${produkLabel} (${newCodes.length} pcs)`.slice(0, 80);
    const { error: trxErr } = await supabase.from('transaksi').insert({
      tgl,
      jenis: 'pengeluaran',
      kategori: 'Stok',
      ket: ketPengeluaran,
      harga: totalModal,
      modal: 0,
      nomor: null,
    });
    if (trxErr) {
      expenseNote = ' (Gagal mencatat pengeluaran otomatis: ' + trxErr.message + ')';
    } else {
      expenseNote = ' & dicatat ke Pengeluaran';
    }
  }

  revalidateStokPaths();

  const dupInfo =
    skippedDuplicates.length > 0
      ? ` (${skippedDuplicates.length} duplikat dilewati)`
      : '';

  return {
    success: `${newCodes.length} unit ${produkLabel} berhasil ditambahkan${dupInfo}${expenseNote}.`,
    addedCount: newCodes.length,
    skippedDuplicates,
  };
}

export async function injectBlankVoucherAction(
  _prev: StokActionResult,
  formData: FormData,
): Promise<StokActionResult> {
  const unitIdsRaw = String(formData.get('unit_ids_json') ?? '[]');
  const targetProdukRaw = String(formData.get('target_produk_id') ?? '').trim();
  const modeBiaya = String(formData.get('mode_biaya') ?? 'tambah');
  const nilaiBiayaRaw = String(formData.get('nilai_biaya') ?? '0').trim();
  const catatPengeluaran = formData.get('catat_pengeluaran') === 'on';
  const tgl = String(formData.get('tgl') ?? '').trim() || todayIso();

  let unitIds: number[] = [];
  try {
    const parsed = JSON.parse(unitIdsRaw);
    if (Array.isArray(parsed)) {
      unitIds = parsed
        .map((x) => Number(x))
        .filter((n) => Number.isInteger(n) && n > 0);
    }
  } catch {
    return { error: 'Daftar unit voucher tidak valid.' };
  }

  if (unitIds.length === 0) {
    return { error: 'Pilih minimal 1 voucher kosong (blank) untuk di-inject.' };
  }

  const nilaiBiaya = nilaiBiayaRaw === '' ? 0 : Number(nilaiBiayaRaw);
  if (!Number.isFinite(nilaiBiaya) || nilaiBiaya < 0) {
    return { error: 'Biaya inject / modal baru tidak boleh negatif.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: 'Sesi login telah berakhir. Silakan masuk kembali.' };
  }

  const deniedMsg = await checkKiosWriteAllowed(supabase, user.id);
  if (deniedMsg) {
    return { error: deniedMsg };
  }

  const targetProdukId = targetProdukRaw ? Number(targetProdukRaw) : null;
  let targetProdukLabel = '';
  if (targetProdukId !== null) {
    if (!Number.isFinite(targetProdukId) || targetProdukId <= 0) {
      return { error: 'Produk tujuan tidak valid.' };
    }
    const { data: pRow, error: pErr } = await supabase
      .from('produk')
      .select('id,nama,varian')
      .eq('id', targetProdukId)
      .maybeSingle();
    if (pErr || !pRow) {
      return { error: 'Produk tujuan inject tidak ditemukan.' };
    }
    targetProdukLabel = pRow.varian ? `${pRow.nama} ${pRow.varian}` : String(pRow.nama);
  }

  const { data: blankRows, error: fetchErr } = await supabase
    .from('stok_unit')
    .select('id,modal_unit,produk_id')
    .in('id', unitIds)
    .eq('status', 'blank');

  if (fetchErr) {
    return { error: fetchErr.message };
  }
  if (!blankRows || blankRows.length === 0) {
    return { error: 'Tidak ada voucher berstatus Blank yang dipilih.' };
  }

  const nowIso = new Date().toISOString();
  let totalExpense = 0;

  if (modeBiaya === 'override') {
    const updatePayload: Record<string, unknown> = {
      status: 'ready',
      injected_at: nowIso,
      modal_unit: nilaiBiaya,
    };
    if (targetProdukId !== null) {
      updatePayload.produk_id = targetProdukId;
    }
    const { error: updErr } = await supabase
      .from('stok_unit')
      .update(updatePayload)
      .in(
        'id',
        blankRows.map((r) => Number(r.id)),
      )
      .eq('status', 'blank');

    if (updErr) return { error: updErr.message };
    totalExpense = nilaiBiaya * blankRows.length;
  } else {
    // Kelompokkan per modal_unit lama agar jumlah query minimal
    const groups = new Map<number, number[]>();
    for (const row of blankRows) {
      const oldModal = Number(row.modal_unit ?? 0);
      const list = groups.get(oldModal) ?? [];
      list.push(Number(row.id));
      groups.set(oldModal, list);
    }

    for (const [oldModal, ids] of groups.entries()) {
      const updatePayload: Record<string, unknown> = {
        status: 'ready',
        injected_at: nowIso,
        modal_unit: oldModal + nilaiBiaya,
      };
      if (targetProdukId !== null) {
        updatePayload.produk_id = targetProdukId;
      }
      const { error: updErr } = await supabase
        .from('stok_unit')
        .update(updatePayload)
        .in('id', ids)
        .eq('status', 'blank');

      if (updErr) return { error: updErr.message };
    }
    totalExpense = nilaiBiaya * blankRows.length;
  }

  let expenseNote = '';
  if (catatPengeluaran && totalExpense > 0) {
    const label = targetProdukLabel || 'Voucher Blank';
    const ketPengeluaran = `Inject ${label} (${blankRows.length} pcs)`.slice(0, 80);
    const { error: trxErr } = await supabase.from('transaksi').insert({
      tgl,
      jenis: 'pengeluaran',
      kategori: 'Stok',
      ket: ketPengeluaran,
      harga: totalExpense,
      modal: 0,
      nomor: null,
    });
    if (!trxErr) {
      expenseNote = ' & biaya inject dicatat ke Pengeluaran';
    }
  }

  revalidateStokPaths();
  return {
    success: `${blankRows.length} voucher berhasil di-inject menjadi Siap Jual${expenseNote}.`,
    addedCount: blankRows.length,
  };
}

export async function deleteStokUnitAction(id: number): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const deniedMsg = await checkKiosWriteAllowed(supabase, user.id);
  if (deniedMsg) return;

  await supabase.from('stok_unit').delete().eq('id', id).neq('status', 'sold');
  revalidateStokPaths();
}
