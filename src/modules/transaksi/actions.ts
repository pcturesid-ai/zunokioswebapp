'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { checkKiosWriteAllowed } from '@/lib/auth/writeGuard';
import { LAYANAN_PERLU_NOMOR } from '@/modules/layanan/constants';
import type { NotaCartItem } from '@/modules/holdbill/types';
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
    kodeNota?: string | null;
    namaPelanggan?: string | null;
  };
}

export interface NotaCheckoutItemSummary {
  id: number;
  kategori: string;
  ket: string;
  nomor: string | null;
  harga: number;
  modal: number;
  dompetModalId: number | null;
  dompetModalNama: string | null;
}

export interface NotaCheckoutResult {
  error?: string;
  success?: string;
  nota?: {
    kodeNota: string;
    tgl: string;
    namaPelanggan: string | null;
    dompetTerimaNama: string | null;
    totalHarga: number;
    totalModal: number;
    uangDiterima: number | null;
    kembalian: number | null;
    items: NotaCheckoutItemSummary[];
  };
}

function parseOptionalPositiveInt(raw: FormDataEntryValue | null): number | null {
  const s = String(raw ?? '').trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function revalidateTransaksiPaths() {
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/transaksi');
  revalidatePath('/dashboard/kasir');
  revalidatePath('/dashboard/rekap');
  revalidatePath('/dashboard/dompet');
  revalidatePath('/dashboard/stok-voucher');
  revalidatePath('/dashboard/produk');
}

function generateKodeNota(tgl: string): string {
  const compactDate = tgl.replace(/-/g, '').slice(2, 8);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `NK-${compactDate}-${rand}`;
}

export async function createTransaksiAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const tgl = String(formData.get('tgl') ?? '').trim();
  const jenis = String(formData.get('jenis') ?? 'penjualan') as JenisTransaksi;
  const kategori = String(formData.get('kategori') ?? '').trim();
  const ket = String(formData.get('ket') ?? '').trim().slice(0, 80);
  const nomorRaw = String(formData.get('nomor') ?? '').trim();
  const namaPelanggan = String(formData.get('nama_pelanggan') ?? '').trim().slice(0, 60) || null;
  const stokUnitId = parseOptionalPositiveInt(formData.get('stok_unit_id')) ?? 0;
  const dompetModalId = parseOptionalPositiveInt(formData.get('dompet_modal_id'));
  const dompetTerimaId =
    jenis === 'penjualan'
      ? parseOptionalPositiveInt(formData.get('dompet_terima_id'))
      : null;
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
  const shouldConsumeStok = jenis === 'penjualan' && stokUnitId > 0;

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
      nama_pelanggan: namaPelanggan,
      dompet_modal_id: dompetModalId,
      dompet_terima_id: dompetTerimaId,
    })
    .select('id,tgl,jenis,kategori,ket,harga,modal,nomor,kode_nota,nama_pelanggan')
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
      await supabase.from('transaksi').delete().eq('id', Number(row.id));
      return { error: 'Stok SN/IMEI baru saja terjual di transaksi lain.' };
    }
  }

  // Perbarui saldo dompet secara atomik (diagregasi per dompet)
  const deltas = new Map<number, number>();
  if (jenis === 'penjualan') {
    if (dompetModalId && modal > 0) {
      deltas.set(dompetModalId, (deltas.get(dompetModalId) ?? 0) - modal);
    }
    if (dompetTerimaId && harga > 0) {
      deltas.set(dompetTerimaId, (deltas.get(dompetTerimaId) ?? 0) + harga);
    }
  } else if (dompetModalId && harga > 0) {
    deltas.set(dompetModalId, (deltas.get(dompetModalId) ?? 0) - harga);
  }

  for (const [dId, delta] of deltas.entries()) {
    if (delta !== 0) {
      await supabase.rpc('adjust_dompet_saldo', {
        p_dompet_id: dId,
        p_delta: delta,
      });
    }
  }

  revalidateTransaksiPaths();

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
      kodeNota: row.kode_nota ? String(row.kode_nota) : null,
      namaPelanggan: row.nama_pelanggan ? String(row.nama_pelanggan) : null,
    },
  };
}

export async function checkoutNotaAction(
  _prev: NotaCheckoutResult,
  formData: FormData,
): Promise<NotaCheckoutResult> {
  const tgl = String(formData.get('tgl') ?? '').trim();
  const namaPelanggan =
    String(formData.get('nama_pelanggan') ?? '').trim().slice(0, 60) || null;
  const dompetTerimaId = parseOptionalPositiveInt(formData.get('dompet_terima_id'));
  const holdBillId = parseOptionalPositiveInt(formData.get('hold_bill_id'));
  const uangDiterimaRaw = String(formData.get('uang_diterima') ?? '').trim();
  const itemsRaw = String(formData.get('items_json') ?? '[]');

  if (!tgl) {
    return { error: 'Tanggal transaksi wajib diisi.' };
  }

  let items: NotaCartItem[] = [];
  try {
    const parsed = JSON.parse(itemsRaw);
    if (Array.isArray(parsed)) {
      items = parsed as NotaCartItem[];
    }
  } catch {
    return { error: 'Format keranjang nota tidak valid.' };
  }

  if (items.length === 0) {
    return { error: 'Keranjang nota masih kosong.' };
  }
  if (items.length > 30) {
    return { error: 'Maksimal 30 item per nota gabungan.' };
  }

  const seenStokIds = new Set<number>();
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const label = item.ket || item.kategori || `Item #${i + 1}`;
    const harga = Number(item.harga ?? 0);
    const modal = Number(item.modal ?? 0);
    const nomor = String(item.nomor ?? '').trim();

    if (!item.kategori || !Number.isFinite(harga) || harga <= 0) {
      return { error: `Harga "${label}" harus lebih dari 0.` };
    }
    if (!Number.isFinite(modal) || modal < 0 || modal > harga) {
      return { error: `Modal "${label}" tidak valid (tidak boleh melebihi harga jual).` };
    }
    if (nomor.length > 60) {
      return { error: `Nomor tujuan "${label}" maksimal 60 karakter.` };
    }
    if (
      LAYANAN_PERLU_NOMOR.has(item.kategori) &&
      !nomor &&
      !(item.stokUnitId && item.stokUnitId > 0)
    ) {
      return { error: `Nomor tujuan wajib diisi untuk "${label}".` };
    }
    if (item.stokUnitId && item.stokUnitId > 0) {
      if (seenStokIds.has(item.stokUnitId)) {
        return { error: `Stok SN/IMEI pada "${label}" tidak boleh duplikat dalam satu nota.` };
      }
      seenStokIds.add(item.stokUnitId);
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: 'Sesi login telah berakhir. Silakan masuk kembali.' };
  }
  const denied = await checkKiosWriteAllowed(supabase, user.id);
  if (denied) return { error: denied };

  // Validasi semua stokUnitId yang dipakai masih 'ready'
  const stokIds = Array.from(seenStokIds);
  const stokSnMap = new Map<number, string>();
  if (stokIds.length > 0) {
    const { data: stokRows, error: stokErr } = await supabase
      .from('stok_unit')
      .select('id,kode_sn,status')
      .in('id', stokIds);

    if (stokErr) return { error: stokErr.message };
    const readyMap = new Map<number, string>();
    for (const r of stokRows ?? []) {
      if (r.status === 'ready') {
        readyMap.set(Number(r.id), String(r.kode_sn));
      }
    }
    for (const sid of stokIds) {
      const sn = readyMap.get(sid);
      if (!sn) {
        return { error: 'Ada stok SN/IMEI di nota yang sudah terjual atau tidak tersedia.' };
      }
      stokSnMap.set(sid, sn);
    }
  }

  // Muat nama dompet untuk ringkasan struk gabungan
  const { data: walletRows } = await supabase
    .from('dompet')
    .select('id,nama');
  const walletNameMap = new Map<number, string>();
  for (const w of walletRows ?? []) {
    walletNameMap.set(Number(w.id), String(w.nama));
  }

  const kodeNota = generateKodeNota(tgl);
  const insertPayloads = items.map((item) => {
    const sid = item.stokUnitId && item.stokUnitId > 0 ? item.stokUnitId : null;
    const nomorClean = String(item.nomor ?? '').trim();
    const finalNomor = nomorClean || (sid ? stokSnMap.get(sid) ?? null : null);
    return {
      tgl,
      jenis: 'penjualan' as const,
      kategori: item.kategori,
      ket: String(item.ket ?? '').trim().slice(0, 80),
      harga: Number(item.harga),
      modal: Number(item.modal),
      nomor: finalNomor,
      kode_nota: kodeNota,
      nama_pelanggan: namaPelanggan,
      dompet_modal_id:
        item.dompetModalId && item.dompetModalId > 0 ? item.dompetModalId : null,
      dompet_terima_id: dompetTerimaId,
    };
  });

  const { data: insertedRows, error: insertErr } = await supabase
    .from('transaksi')
    .insert(insertPayloads)
    .select('id,kategori,ket,nomor,harga,modal,dompet_modal_id');

  if (insertErr || !insertedRows || insertedRows.length !== items.length) {
    return { error: insertErr?.message ?? 'Gagal menyimpan transaksi nota gabungan.' };
  }

  // Tandai stok fisik SN/IMEI menjadi 'sold'
  const nowIso = new Date().toISOString();
  const consumedStokIds: number[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const sid = items[i].stokUnitId;
    if (!sid || sid <= 0) continue;
    const trxId = Number(insertedRows[i].id);
    const { data: updStok } = await supabase
      .from('stok_unit')
      .update({
        status: 'sold',
        sold_at: nowIso,
        transaksi_id: trxId,
      })
      .eq('id', sid)
      .eq('status', 'ready')
      .select('id')
      .maybeSingle();

    if (!updStok) {
      // Rollback seluruh batch nota agar tidak ada data separuh jadi
      if (consumedStokIds.length > 0) {
        await supabase
          .from('stok_unit')
          .update({ status: 'ready', sold_at: null, transaksi_id: null })
          .in('id', consumedStokIds);
      }
      await supabase
        .from('transaksi')
        .delete()
        .in(
          'id',
          insertedRows.map((r) => Number(r.id)),
        );
      return { error: 'Salah satu stok SN/IMEI baru saja terjual di transaksi lain.' };
    }
    consumedStokIds.push(sid);
  }

  // Agregasi perubahan saldo per dompet secara atomik
  const deltas = new Map<number, number>();
  let totalHarga = 0;
  let totalModal = 0;
  const summaryItems: NotaCheckoutItemSummary[] = [];

  for (const row of insertedRows) {
    const h = Number(row.harga);
    const m = Number(row.modal);
    const dmId = row.dompet_modal_id == null ? null : Number(row.dompet_modal_id);
    totalHarga += h;
    totalModal += m;
    if (dmId && m > 0) {
      deltas.set(dmId, (deltas.get(dmId) ?? 0) - m);
    }
    summaryItems.push({
      id: Number(row.id),
      kategori: String(row.kategori),
      ket: String(row.ket ?? ''),
      nomor: row.nomor ? String(row.nomor) : null,
      harga: h,
      modal: m,
      dompetModalId: dmId,
      dompetModalNama: dmId ? walletNameMap.get(dmId) ?? null : null,
    });
  }

  if (dompetTerimaId && totalHarga > 0) {
    deltas.set(dompetTerimaId, (deltas.get(dompetTerimaId) ?? 0) + totalHarga);
  }

  for (const [dId, delta] of deltas.entries()) {
    if (delta !== 0) {
      await supabase.rpc('adjust_dompet_saldo', {
        p_dompet_id: dId,
        p_delta: delta,
      });
    }
  }

  // Catat ringkasan mutasi untuk nota gabungan
  if (dompetTerimaId || insertedRows.some((r) => r.dompet_modal_id != null)) {
    await supabase.from('dompet_mutasi').insert({
      tgl,
      jenis: 'transaksi',
      ke_dompet_id: dompetTerimaId,
      nominal: totalHarga,
      biaya_admin: 0,
      kode_nota: kodeNota,
      ket: `Nota ${items.length} item${namaPelanggan ? ` - ${namaPelanggan}` : ''}`.slice(
        0,
        120,
      ),
    });
  }

  // Hapus hold bill jika nota ini berasal dari hold bill
  if (holdBillId) {
    await supabase.from('hold_bills').delete().eq('id', holdBillId);
  }

  const parsedBayar = uangDiterimaRaw === '' ? null : Number(uangDiterimaRaw);
  const uangDiterima =
    parsedBayar !== null && Number.isFinite(parsedBayar) && parsedBayar >= 0
      ? parsedBayar
      : null;
  const kembalian =
    uangDiterima !== null && uangDiterima >= totalHarga
      ? uangDiterima - totalHarga
      : null;

  revalidateTransaksiPaths();

  return {
    success: `Nota ${kodeNota} (${items.length} item) berhasil diselesaikan!`,
    nota: {
      kodeNota,
      tgl,
      namaPelanggan,
      dompetTerimaNama: dompetTerimaId ? walletNameMap.get(dompetTerimaId) ?? null : null,
      totalHarga,
      totalModal,
      uangDiterima,
      kembalian,
      items: summaryItems,
    },
  };
}

export async function deleteTransaksiAction(id: number): Promise<void> {
  const supabase = await createClient();
  const { data: trx } = await supabase
    .from('transaksi')
    .select('id,jenis,harga,modal,dompet_modal_id,dompet_terima_id,kode_nota,ket,tgl')
    .eq('id', id)
    .maybeSingle();

  // Kembalikan stok SN/IMEI yang terhubung ke transaksi ini menjadi 'ready'
  await supabase
    .from('stok_unit')
    .update({ status: 'ready', sold_at: null, transaksi_id: null })
    .eq('transaksi_id', id);

  const { error: delErr } = await supabase.from('transaksi').delete().eq('id', id);

  if (!delErr && trx) {
    const harga = Number(trx.harga ?? 0);
    const modal = Number(trx.modal ?? 0);
    const dmId = trx.dompet_modal_id == null ? null : Number(trx.dompet_modal_id);
    const dtId = trx.dompet_terima_id == null ? null : Number(trx.dompet_terima_id);

    const reverseDeltas = new Map<number, number>();
    if (trx.jenis === 'penjualan') {
      if (dmId && modal > 0) {
        reverseDeltas.set(dmId, (reverseDeltas.get(dmId) ?? 0) + modal);
      }
      if (dtId && harga > 0) {
        reverseDeltas.set(dtId, (reverseDeltas.get(dtId) ?? 0) - harga);
      }
    } else if (dmId && harga > 0) {
      reverseDeltas.set(dmId, (reverseDeltas.get(dmId) ?? 0) + harga);
    }

    for (const [dId, delta] of reverseDeltas.entries()) {
      if (delta !== 0) {
        await supabase.rpc('adjust_dompet_saldo', {
          p_dompet_id: dId,
          p_delta: delta,
        });
      }
    }

    if (reverseDeltas.size > 0) {
      await supabase.from('dompet_mutasi').insert({
        tgl: String(trx.tgl),
        jenis: 'hapus_transaksi',
        nominal: harga,
        biaya_admin: 0,
        kode_nota: trx.kode_nota ? String(trx.kode_nota) : null,
        ket: `Batal trx #${id}: ${String(trx.ket ?? '')}`.slice(0, 120),
      });
    }
  }

  revalidateTransaksiPaths();
}
