'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requirePlatformAdmin } from '@/lib/auth/guard';
import type { AdminActionState, AdminRole, AnnouncementVariant, InvoiceStatus } from './types';

function revalidateAdminAll() {
  revalidatePath('/admin');
  revalidatePath('/admin/kios');
  revalidatePath('/admin/pembayaran');
  revalidatePath('/admin/pengguna');
  revalidatePath('/admin/pengumuman');
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/billing');
}

export async function manageSubscriptionAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requirePlatformAdmin();
  const kiosId = String(formData.get('kiosId') ?? '').trim();
  const planId = String(formData.get('planId') ?? '').trim() || null;
  const status = String(formData.get('status') ?? 'active').trim();
  const addDaysRaw = String(formData.get('addDays') ?? '0').trim();
  const customEndRaw = String(formData.get('customEnd') ?? '').trim();
  const recordInvoice = formData.get('recordInvoice') === 'on' || formData.get('recordInvoice') === 'true';
  const amountIdr = Number(formData.get('amountIdr') ?? 0);
  const metodeBayar = String(formData.get('metodeBayar') ?? 'Transfer Manual / WA').trim();
  const catatan = String(formData.get('catatan') ?? '').trim();
  const invoiceStatus = (String(formData.get('invoiceStatus') ?? 'paid').trim() || 'paid') as InvoiceStatus;

  if (!kiosId) {
    return { error: 'ID Kios tidak valid.' };
  }

  const addDays = Number.isFinite(Number(addDaysRaw)) ? Math.round(Number(addDaysRaw)) : 0;
  const customEnd = customEndRaw ? new Date(`${customEndRaw}T23:59:59+07:00`).toISOString() : null;

  const supabase = await createClient();
  const { error } = await supabase.rpc('admin_extend_or_update_subscription', {
    p_kios_id: kiosId,
    p_plan_id: planId,
    p_status: status,
    p_add_days: customEnd ? 0 : addDays,
    p_custom_end: customEnd,
    p_record_invoice: recordInvoice,
    p_amount_idr: Number.isFinite(amountIdr) && amountIdr >= 0 ? amountIdr : 0,
    p_metode_bayar: metodeBayar,
    p_catatan: catatan,
    p_invoice_status: invoiceStatus,
  });

  if (error) {
    return { error: error.message };
  }

  revalidateAdminAll();
  return { success: 'Status langganan kios berhasil diperbarui!' };
}

export async function quickExtendKiosAction(formData: FormData): Promise<void> {
  await requirePlatformAdmin();
  const kiosId = String(formData.get('kiosId') ?? '').trim();
  const planId = String(formData.get('planId') ?? '').trim() || null;
  const days = Number(formData.get('days') ?? 30);
  const amountIdr = Number(formData.get('amountIdr') ?? 35000);
  const recordInvoice = formData.get('recordInvoice') !== 'false';
  const status = String(formData.get('status') ?? 'active').trim();

  if (!kiosId) return;

  const supabase = await createClient();
  await supabase.rpc('admin_extend_or_update_subscription', {
    p_kios_id: kiosId,
    p_plan_id: planId,
    p_status: status,
    p_add_days: Number.isFinite(days) ? Math.round(days) : 30,
    p_custom_end: null,
    p_record_invoice: recordInvoice,
    p_amount_idr: Number.isFinite(amountIdr) ? Math.max(0, amountIdr) : 35000,
    p_metode_bayar: 'Perpanjangan Cepat WA',
    p_catatan: `Perpanjangan cepat +${days} hari`,
    p_invoice_status: 'paid',
  });

  revalidateAdminAll();
}

export async function updateKiosMetaAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requirePlatformAdmin();
  const kiosId = String(formData.get('kiosId') ?? '').trim();
  const nama = String(formData.get('nama') ?? '').trim();
  const noWa = String(formData.get('noWa') ?? '').trim();
  const catatanAdmin = String(formData.get('catatanAdmin') ?? '').trim();
  const isSuspended = formData.get('isSuspended') === 'on' || formData.get('isSuspended') === 'true';

  if (!kiosId || !nama) {
    return { error: 'Nama kios wajib diisi.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('admin_update_kios_meta', {
    p_kios_id: kiosId,
    p_nama: nama,
    p_no_wa: noWa,
    p_catatan_admin: catatanAdmin,
    p_is_suspended: isSuspended,
  });

  if (error) {
    return { error: error.message };
  }

  revalidateAdminAll();
  return { success: 'Profil & status kios berhasil disimpan!' };
}

export async function toggleSuspendKiosAction(formData: FormData): Promise<void> {
  await requirePlatformAdmin();
  const kiosId = String(formData.get('kiosId') ?? '').trim();
  const nama = String(formData.get('nama') ?? '').trim();
  const noWa = String(formData.get('noWa') ?? '').trim();
  const catatanAdmin = String(formData.get('catatanAdmin') ?? '').trim();
  const nextSuspend = formData.get('nextSuspend') === 'true';

  if (!kiosId || !nama) return;

  const supabase = await createClient();
  await supabase.rpc('admin_update_kios_meta', {
    p_kios_id: kiosId,
    p_nama: nama,
    p_no_wa: noWa,
    p_catatan_admin: catatanAdmin,
    p_is_suspended: nextSuspend,
  });

  revalidateAdminAll();
}

export async function recordManualInvoiceAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requirePlatformAdmin();
  const kiosId = String(formData.get('kiosId') ?? '').trim();
  const planId = String(formData.get('planId') ?? '').trim() || null;
  const durationDays = Number(formData.get('durationDays') ?? 30);
  const amountIdr = Number(formData.get('amountIdr') ?? 0);
  const metodeBayar = String(formData.get('metodeBayar') ?? 'Transfer Manual / WA').trim();
  const catatan = String(formData.get('catatan') ?? '').trim();
  const invoiceStatus = (String(formData.get('invoiceStatus') ?? 'paid').trim() || 'paid') as InvoiceStatus;

  if (!kiosId || !Number.isFinite(amountIdr) || amountIdr < 0) {
    return { error: 'Pilih kios dan isi nominal pembayaran yang valid.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('admin_extend_or_update_subscription', {
    p_kios_id: kiosId,
    p_plan_id: planId,
    p_status: 'active',
    p_add_days: Number.isFinite(durationDays) && durationDays > 0 ? Math.round(durationDays) : 30,
    p_custom_end: null,
    p_record_invoice: true,
    p_amount_idr: amountIdr,
    p_metode_bayar: metodeBayar,
    p_catatan: catatan,
    p_invoice_status: invoiceStatus,
  });

  if (error) {
    return { error: error.message };
  }

  revalidateAdminAll();
  return {
    success:
      invoiceStatus === 'paid'
        ? 'Pembayaran lunas dicatat & masa aktif kios diperpanjang!'
        : 'Tagihan pending berhasil dibuat.',
  };
}

export async function resolveInvoiceAction(formData: FormData): Promise<void> {
  await requirePlatformAdmin();
  const invoiceId = String(formData.get('invoiceId') ?? '').trim();
  const newStatus = String(formData.get('newStatus') ?? 'paid').trim();
  const addDays = Number(formData.get('addDays') ?? 30);

  if (!invoiceId) return;

  const supabase = await createClient();
  await supabase.rpc('admin_confirm_or_cancel_invoice', {
    p_invoice_id: invoiceId,
    p_new_status: newStatus,
    p_add_days: Number.isFinite(addDays) && addDays > 0 ? Math.round(addDays) : 30,
  });

  revalidateAdminAll();
}

export async function savePlanAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requirePlatformAdmin();
  const id = String(formData.get('id') ?? '').trim();
  const code = String(formData.get('code') ?? '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const name = String(formData.get('name') ?? '').trim();
  const monthlyPriceIdr = Number(formData.get('monthlyPriceIdr') ?? 0);
  const trialDays = Number(formData.get('trialDays') ?? 14);
  const maxKasir = Number(formData.get('maxKasir') ?? 1);
  const maxProduk = Number(formData.get('maxProduk') ?? 100);
  const description = String(formData.get('description') ?? '').trim();
  const isActive = formData.get('isActive') === 'on' || formData.get('isActive') === 'true';

  if (!name || code.length < 2) {
    return { error: 'Nama paket dan kode paket (min. 2 huruf/angka) wajib diisi.' };
  }

  const supabase = await createClient();
  const payload = {
    code,
    name,
    monthly_price_idr: Math.max(0, Number.isFinite(monthlyPriceIdr) ? monthlyPriceIdr : 0),
    trial_days: Math.max(0, Number.isFinite(trialDays) ? Math.round(trialDays) : 14),
    max_kasir: Math.max(1, Number.isFinite(maxKasir) ? Math.round(maxKasir) : 1),
    max_produk: Math.max(1, Number.isFinite(maxProduk) ? Math.round(maxProduk) : 100),
    description,
    is_active: isActive,
  };

  if (id) {
    const { error } = await supabase.from('plans').update(payload).eq('id', id);
    if (error) return { error: error.message };
    await supabase.rpc('admin_log_action', {
      p_action: 'plan_update',
      p_target_type: 'plan',
      p_target_id: id,
      p_summary: `Memperbarui paket "${name}" (Rp ${payload.monthly_price_idr}/bln)`,
    });
  } else {
    const { error } = await supabase.from('plans').insert(payload);
    if (error) return { error: error.message };
    await supabase.rpc('admin_log_action', {
      p_action: 'plan_create',
      p_target_type: 'plan',
      p_target_id: code,
      p_summary: `Menambah paket baru "${name}" (Rp ${payload.monthly_price_idr}/bln)`,
    });
  }

  revalidateAdminAll();
  return { success: id ? 'Paket langganan diperbarui!' : 'Paket langganan baru ditambahkan!' };
}

export async function togglePlanActiveAction(formData: FormData): Promise<void> {
  await requirePlatformAdmin();
  const id = String(formData.get('id') ?? '').trim();
  const name = String(formData.get('name') ?? '').trim();
  const nextActive = formData.get('nextActive') === 'true';

  if (!id) return;

  const supabase = await createClient();
  const { error } = await supabase.from('plans').update({ is_active: nextActive }).eq('id', id);
  if (!error) {
    await supabase.rpc('admin_log_action', {
      p_action: 'plan_toggle',
      p_target_type: 'plan',
      p_target_id: id,
      p_summary: `Paket "${name}" diubah ke ${nextActive ? 'aktif' : 'nonaktif'}`,
    });
  }

  revalidateAdminAll();
}

export async function addPlatformAdminAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requirePlatformAdmin();
  const email = String(formData.get('email') ?? '').trim();
  const role = (String(formData.get('role') ?? 'super_admin').trim() || 'super_admin') as AdminRole;

  if (!email) {
    return { error: 'Masukkan email akun yang sudah terdaftar.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('admin_add_platform_admin', {
    p_email: email,
    p_role: role,
  });

  if (error) {
    return { error: error.message };
  }

  revalidateAdminAll();
  return { success: `${email} berhasil ditetapkan sebagai ${role === 'super_admin' ? 'Super Admin' : 'Support'}.` };
}

export async function removePlatformAdminAction(formData: FormData): Promise<void> {
  await requirePlatformAdmin();
  const userId = String(formData.get('userId') ?? '').trim();
  if (!userId) return;

  const supabase = await createClient();
  await supabase.rpc('admin_remove_platform_admin', { p_user_id: userId });

  revalidateAdminAll();
}

export async function createAnnouncementAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requirePlatformAdmin();
  const title = String(formData.get('title') ?? '').trim();
  const body = String(formData.get('body') ?? '').trim();
  const variant = (String(formData.get('variant') ?? 'info').trim() || 'info') as AnnouncementVariant;
  const expiresAtRaw = String(formData.get('expiresAt') ?? '').trim();

  if (!title || !body) {
    return { error: 'Judul dan isi pengumuman wajib diisi.' };
  }

  const expiresAt = expiresAtRaw ? new Date(`${expiresAtRaw}T23:59:59+07:00`).toISOString() : null;

  const supabase = await createClient();
  const { error } = await supabase.from('platform_announcements').insert({
    title,
    body,
    variant,
    is_active: true,
    expires_at: expiresAt,
    created_by: ctx.userId,
  });

  if (error) {
    return { error: error.message };
  }

  await supabase.rpc('admin_log_action', {
    p_action: 'announcement_create',
    p_target_type: 'announcement',
    p_target_id: title.slice(0, 40),
    p_summary: `Membuat pengumuman (${variant}): "${title}"`,
  });

  revalidateAdminAll();
  return { success: 'Pengumuman berhasil dipublikasikan ke Beranda kios!' };
}

export async function toggleAnnouncementAction(formData: FormData): Promise<void> {
  await requirePlatformAdmin();
  const id = Number(formData.get('id') ?? 0);
  const nextActive = formData.get('nextActive') === 'true';
  if (!id) return;

  const supabase = await createClient();
  await supabase.from('platform_announcements').update({ is_active: nextActive }).eq('id', id);
  await supabase.rpc('admin_log_action', {
    p_action: 'announcement_toggle',
    p_target_type: 'announcement',
    p_target_id: String(id),
    p_summary: `Mengubah status pengumuman #${id} menjadi ${nextActive ? 'aktif' : 'nonaktif'}`,
  });

  revalidateAdminAll();
}

export async function deleteAnnouncementAction(formData: FormData): Promise<void> {
  await requirePlatformAdmin();
  const id = Number(formData.get('id') ?? 0);
  if (!id) return;

  const supabase = await createClient();
  await supabase.from('platform_announcements').delete().eq('id', id);
  await supabase.rpc('admin_log_action', {
    p_action: 'announcement_delete',
    p_target_type: 'announcement',
    p_target_id: String(id),
    p_summary: `Menghapus pengumuman #${id}`,
  });

  revalidateAdminAll();
}

export async function updatePlatformSettingsAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requirePlatformAdmin();
  const platformName = String(formData.get('platformName') ?? 'Zuno Kios').trim();
  const adminWhatsapp = String(formData.get('adminWhatsapp') ?? '').replace(/[^0-9]/g, '');
  const defaultPriceIdr = Number(formData.get('defaultPriceIdr') ?? 35000);
  const defaultTrialDays = Number(formData.get('defaultTrialDays') ?? 14);
  const paymentBankName = String(formData.get('paymentBankName') ?? '').trim();
  const paymentAccountNumber = String(formData.get('paymentAccountNumber') ?? '').trim();
  const paymentAccountHolder = String(formData.get('paymentAccountHolder') ?? '').trim();
  const allowRegistration =
    formData.get('allowRegistration') === 'on' || formData.get('allowRegistration') === 'true';

  if (!platformName || !adminWhatsapp) {
    return { error: 'Nama platform dan nomor WhatsApp admin wajib diisi.' };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from('platform_settings')
    .upsert({
      id: 1,
      platform_name: platformName,
      admin_whatsapp: adminWhatsapp,
      default_price_idr: Math.max(0, Number.isFinite(defaultPriceIdr) ? defaultPriceIdr : 35000),
      default_trial_days: Math.max(0, Number.isFinite(defaultTrialDays) ? Math.round(defaultTrialDays) : 14),
      payment_bank_name: paymentBankName,
      payment_account_number: paymentAccountNumber,
      payment_account_holder: paymentAccountHolder,
      allow_registration: allowRegistration,
      updated_at: new Date().toISOString(),
    });

  if (error) {
    return { error: error.message };
  }

  await supabase.rpc('admin_log_action', {
    p_action: 'settings_update',
    p_target_type: 'settings',
    p_target_id: '1',
    p_summary: `Update pengaturan global (WA: ${adminWhatsapp}, Harga: Rp ${defaultPriceIdr}, Registrasi: ${allowRegistration ? 'Buka' : 'Tutup'})`,
  });

  revalidateAdminAll();
  return { success: 'Pengaturan global SaaS berhasil disimpan!' };
}
