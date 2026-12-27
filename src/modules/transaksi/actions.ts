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
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    try {
      const [{ data: adminRow }, { data: memberRow }] = await Promise.all([
        supabase
          .from('platform_admins')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('kios_members')
          .select('kios_id, kios(is_suspended)')
          .eq('user_id', user.id)
          .limit(1)
          .maybeSingle(),
      ]);

      if (!adminRow) {
        let kiosId: string | null = memberRow ? String(memberRow.kios_id) : null;
        let isSuspended = false;
        if (memberRow) {
          const kRel = memberRow.kios as { is_suspended?: boolean } | { is_suspended?: boolean }[] | null;
          isSuspended = Boolean(Array.isArray(kRel) ? kRel[0]?.is_suspended : kRel?.is_suspended);
        } else {
          const { data: ownedKios } = await supabase
            .from('kios')
            .select('id, is_suspended')
            .eq('owner_id', user.id)
            .limit(1)
            .maybeSingle();
          if (ownedKios) {
            kiosId = String(ownedKios.id);
            isSuspended = Boolean(ownedKios.is_suspended);
          }
        }

        if (isSuspended) {
          return {
            error:
              'Kios Anda sedang dibekukan sementara oleh Admin. Hubungi Admin di menu Akun.',
          };
        }

        if (kiosId) {
          const { data: subRow } = await supabase
            .from('subscriptions')
            .select('status, current_period_end')
            .eq('kios_id', kiosId)
            .maybeSingle();
          if (subRow) {
            const endMs = new Date(String(subRow.current_period_end)).getTime();
            if (
              subRow.status === 'past_due' ||
              subRow.status === 'canceled' ||
              Number.isNaN(endMs) ||
              endMs <= Date.now()
            ) {
              return {
                error:
                  'Masa aktif langganan kios sudah berakhir. Silakan perpanjang di menu Akun.',
              };
            }
          }
        }
      }
    } catch {
      // Abaikan jika tabel migrasi 015 belum diterapkan
    }
  }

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
