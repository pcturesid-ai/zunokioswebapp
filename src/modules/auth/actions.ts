'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { env } from '@/lib/env';
import { PRODUK_STANDAR } from '@/modules/produk/defaults';
import { DEFAULT_TARIF_TRANSFER } from '@/modules/transfer/defaults';

export interface AuthActionState {
  error?: string;
  success?: string;
}

function mapAuthError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) {
    return 'Email atau kata sandi salah.';
  }
  if (m.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Cek kotak masuk atau folder spam email kamu.';
  }
  if (m.includes('user already registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk.';
  }
  if (m.includes('password should be at least')) {
    return 'Kata sandi minimal 6 karakter.';
  }
  return msg;
}

async function seedDefaultProductsIfEmpty(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<void> {
  const { count } = await supabase
    .from('produk')
    .select('id', { count: 'exact', head: true });

  if (count === 0) {
    await supabase.from('produk').insert(
      PRODUK_STANDAR.map((item) => ({
        kategori: item.kategori,
        operator: item.operator,
        nama: item.nama,
        varian: item.varian,
        modal: item.modal,
        harga_jual: item.harga_jual,
        aktif: true,
      })),
    );
  }

  const { count: tarifCount } = await supabase
    .from('tarif_transfer_bank')
    .select('id', { count: 'exact', head: true });

  if (tarifCount === 0) {
    await supabase.from('tarif_transfer_bank').insert(DEFAULT_TARIF_TRANSFER);
  }
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    return { error: 'Konfigurasi Supabase (.env.local) belum diisi.' };
  }

  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!email || !password) {
    return { error: 'Email dan kata sandi wajib diisi.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: mapAuthError(error.message) };
  }

  redirect('/dashboard');
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    return { error: 'Konfigurasi Supabase (.env.local) belum diisi.' };
  }

  const namaKios = String(formData.get('namaKios') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!namaKios || !email || !password) {
    return { error: 'Nama kios, email, dan kata sandi wajib diisi.' };
  }

  if (password.length < 6) {
    return { error: 'Kata sandi minimal 6 karakter.' };
  }

  const supabase = await createClient();

  try {
    const { data: settings } = await supabase
      .from('platform_settings')
      .select('allow_registration')
      .eq('id', 1)
      .maybeSingle();

    if (settings && settings.allow_registration === false) {
      return {
        error: 'Pendaftaran akun baru sedang ditutup sementara oleh Admin.',
      };
    }
  } catch {
    // Abaikan jika tabel migrasi 015 belum tersedia
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { nama_kios: namaKios },
    },
  });

  if (error) {
    return { error: mapAuthError(error.message) };
  }

  if (data.session && data.user) {
    const { data: kiosRow, error: kiosError } = await supabase
      .from('kios')
      .insert({ nama: namaKios, owner_id: data.user.id })
      .select('id')
      .single();

    if (!kiosError && kiosRow) {
      await supabase.from('kios_members').insert({
        kios_id: kiosRow.id,
        user_id: data.user.id,
        role: 'owner',
      });
      await seedDefaultProductsIfEmpty(supabase);
    }

    redirect('/dashboard');
  }

  return {
    success:
      'Akun berhasil dibuat. Silakan cek email kamu untuk konfirmasi sebelum masuk.',
  };
}

export async function createKiosAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const namaKios = String(formData.get('namaKios') ?? '').trim();
  if (!namaKios) {
    return { error: 'Nama kios wajib diisi.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: kiosRow, error: kiosError } = await supabase
    .from('kios')
    .insert({ nama: namaKios, owner_id: user.id })
    .select('id')
    .single();

  if (kiosError || !kiosRow) {
    return {
      error:
        kiosError?.message ??
        'Gagal membuat kios. Pastikan migrasi 010_tenants_and_members.sql sudah diterapkan.',
    };
  }

  const { error: memberError } = await supabase.from('kios_members').insert({
    kios_id: kiosRow.id,
    user_id: user.id,
    role: 'owner',
  });

  if (memberError) {
    return { error: memberError.message };
  }

  await seedDefaultProductsIfEmpty(supabase);

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/produk');
  revalidatePath('/dashboard/billing');
  return { success: 'Kios berhasil dibuat!' };
}

export async function updateKiosNameAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const namaKios = String(formData.get('namaKios') ?? '').trim();
  const kiosId = String(formData.get('kiosId') ?? '').trim();

  if (!namaKios) {
    return { error: 'Nama konter wajib diisi.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  if (!kiosId) {
    const { data: kiosRow, error: kiosError } = await supabase
      .from('kios')
      .insert({ nama: namaKios, owner_id: user.id })
      .select('id')
      .single();

    if (kiosError || !kiosRow) {
      return { error: kiosError?.message ?? 'Gagal membuat kios.' };
    }

    const { error: memberError } = await supabase.from('kios_members').insert({
      kios_id: kiosRow.id,
      user_id: user.id,
      role: 'owner',
    });

    if (memberError) {
      return { error: memberError.message };
    }

    await seedDefaultProductsIfEmpty(supabase);
  } else {
    const { error } = await supabase
      .from('kios')
      .update({ nama: namaKios })
      .eq('id', kiosId);

    if (error) {
      return { error: error.message };
    }
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/billing');
  return { success: 'Nama konter berhasil disimpan!' };
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
