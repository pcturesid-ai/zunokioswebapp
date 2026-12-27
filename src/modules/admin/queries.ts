import { createClient } from '@/lib/supabase/server';
import type {
  AdminAuditLog,
  AdminDailyTrendPoint,
  AdminExpiringKios,
  AdminInvoiceRow,
  AdminOverviewData,
  AdminPlanRow,
  AdminTenantRow,
  AdminUserRow,
  PlatformAnnouncement,
  PlatformSettings,
} from './types';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  id: 1,
  platform_name: 'Zuno Kios',
  admin_whatsapp: '6281234567890',
  default_price_idr: 35000,
  default_trial_days: 14,
  payment_bank_name: 'BRI / BCA / QRIS',
  payment_account_number: '',
  payment_account_holder: 'Admin Zuno Kios',
  allow_registration: true,
  updated_at: '',
};

const EMPTY_OVERVIEW: AdminOverviewData = {
  total_kios: 0,
  suspended_kios: 0,
  active_kios: 0,
  trial_kios: 0,
  expired_kios: 0,
  total_users: 0,
  new_users_7d: 0,
  mrr_idr: 0,
  revenue_month_idr: 0,
  revenue_total_idr: 0,
  pending_invoices_count: 0,
  platform_tx_total: 0,
  platform_tx_today: 0,
  platform_gmv_total: 0,
  platform_gmv_month: 0,
  platform_produk_total: 0,
  daily_trend: [],
  expiring_soon: [],
};

export async function getAdminOverview(): Promise<AdminOverviewData> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('admin_get_overview');
    if (error || !data) return EMPTY_OVERVIEW;
    const raw = data as Partial<AdminOverviewData>;
    return {
      total_kios: Number(raw.total_kios ?? 0),
      suspended_kios: Number(raw.suspended_kios ?? 0),
      active_kios: Number(raw.active_kios ?? 0),
      trial_kios: Number(raw.trial_kios ?? 0),
      expired_kios: Number(raw.expired_kios ?? 0),
      total_users: Number(raw.total_users ?? 0),
      new_users_7d: Number(raw.new_users_7d ?? 0),
      mrr_idr: Number(raw.mrr_idr ?? 0),
      revenue_month_idr: Number(raw.revenue_month_idr ?? 0),
      revenue_total_idr: Number(raw.revenue_total_idr ?? 0),
      pending_invoices_count: Number(raw.pending_invoices_count ?? 0),
      platform_tx_total: Number(raw.platform_tx_total ?? 0),
      platform_tx_today: Number(raw.platform_tx_today ?? 0),
      platform_gmv_total: Number(raw.platform_gmv_total ?? 0),
      platform_gmv_month: Number(raw.platform_gmv_month ?? 0),
      platform_produk_total: Number(raw.platform_produk_total ?? 0),
      daily_trend: Array.isArray(raw.daily_trend)
        ? (raw.daily_trend as AdminDailyTrendPoint[]).map((d) => ({
            tgl: String(d.tgl),
            tx_count: Number(d.tx_count ?? 0),
            gmv_idr: Number(d.gmv_idr ?? 0),
            paid_idr: Number(d.paid_idr ?? 0),
            new_kios: Number(d.new_kios ?? 0),
          }))
        : [],
      expiring_soon: Array.isArray(raw.expiring_soon)
        ? (raw.expiring_soon as AdminExpiringKios[]).map((k) => ({
            ...k,
            monthly_price_idr: Number(k.monthly_price_idr ?? 35000),
            days_left: Number(k.days_left ?? 0),
            is_suspended: Boolean(k.is_suspended),
          }))
        : [],
    };
  } catch {
    return EMPTY_OVERVIEW;
  }
}

export async function getAdminTenants(): Promise<AdminTenantRow[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('admin_list_tenants');
    if (error || !Array.isArray(data)) return [];
    return (data as AdminTenantRow[]).map((row) => ({
      ...row,
      monthly_price_idr: Number(row.monthly_price_idr ?? 35000),
      days_left: Number(row.days_left ?? 0),
      member_count: Number(row.member_count ?? 0),
      produk_count: Number(row.produk_count ?? 0),
      tx_count: Number(row.tx_count ?? 0),
      gmv_idr: Number(row.gmv_idr ?? 0),
      is_suspended: Boolean(row.is_suspended),
    }));
  } catch {
    return [];
  }
}

export async function getAdminUsers(): Promise<AdminUserRow[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('admin_list_users');
    if (error || !Array.isArray(data)) return [];
    return (data as AdminUserRow[]).map((u) => ({
      ...u,
      kios_list: Array.isArray(u.kios_list) ? u.kios_list : [],
    }));
  } catch {
    return [];
  }
}

export async function getAdminInvoices(): Promise<AdminInvoiceRow[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('admin_list_invoices');
    if (error || !Array.isArray(data)) return [];
    return (data as AdminInvoiceRow[]).map((inv) => ({
      ...inv,
      amount_idr: Number(inv.amount_idr ?? 0),
    }));
  } catch {
    return [];
  }
}

export async function getAdminPlans(): Promise<AdminPlanRow[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('plans')
      .select('id,code,name,monthly_price_idr,max_kasir,max_produk,description,trial_days,is_active,created_at')
      .order('monthly_price_idr', { ascending: true });
    if (error || !data) return [];
    return data.map((p) => ({
      id: String(p.id),
      code: String(p.code),
      name: String(p.name),
      monthly_price_idr: Number(p.monthly_price_idr ?? 0),
      max_kasir: Number(p.max_kasir ?? 1),
      max_produk: Number(p.max_produk ?? 100),
      description: String(p.description ?? ''),
      trial_days: Number(p.trial_days ?? 14),
      is_active: Boolean(p.is_active),
      created_at: String(p.created_at),
    }));
  } catch {
    return [];
  }
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('platform_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (error || !data) return DEFAULT_PLATFORM_SETTINGS;
    return {
      id: Number(data.id),
      platform_name: String(data.platform_name ?? 'Zuno Kios'),
      admin_whatsapp: String(data.admin_whatsapp ?? '6281234567890'),
      default_price_idr: Number(data.default_price_idr ?? 35000),
      default_trial_days: Number(data.default_trial_days ?? 14),
      payment_bank_name: String(data.payment_bank_name ?? 'BRI / BCA / QRIS'),
      payment_account_number: String(data.payment_account_number ?? ''),
      payment_account_holder: String(data.payment_account_holder ?? 'Admin Zuno Kios'),
      allow_registration: data.allow_registration !== false,
      updated_at: String(data.updated_at ?? ''),
    };
  } catch {
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

export async function getAdminAnnouncements(): Promise<PlatformAnnouncement[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('platform_announcements')
      .select('id,title,body,variant,is_active,expires_at,created_by,created_at')
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map((a) => ({
      id: Number(a.id),
      title: String(a.title),
      body: String(a.body),
      variant: a.variant as PlatformAnnouncement['variant'],
      is_active: Boolean(a.is_active),
      expires_at: a.expires_at ? String(a.expires_at) : null,
      created_by: a.created_by ? String(a.created_by) : null,
      created_at: String(a.created_at),
    }));
  } catch {
    return [];
  }
}

export async function getActiveAnnouncements(): Promise<PlatformAnnouncement[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('platform_announcements')
      .select('id,title,body,variant,is_active,expires_at,created_by,created_at')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(5);
    if (error || !data) return [];
    const nowMs = Date.now();
    return data
      .filter((a) => !a.expires_at || new Date(String(a.expires_at)).getTime() > nowMs)
      .map((a) => ({
        id: Number(a.id),
        title: String(a.title),
        body: String(a.body),
        variant: a.variant as PlatformAnnouncement['variant'],
        is_active: Boolean(a.is_active),
        expires_at: a.expires_at ? String(a.expires_at) : null,
        created_by: a.created_by ? String(a.created_by) : null,
        created_at: String(a.created_at),
      }));
  } catch {
    return [];
  }
}

export async function getAdminAuditLogs(limit = 40): Promise<AdminAuditLog[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('admin_audit_logs')
      .select('id,admin_user_id,admin_email,action,target_type,target_id,summary,created_at')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return data.map((l) => ({
      id: Number(l.id),
      admin_user_id: l.admin_user_id ? String(l.admin_user_id) : null,
      admin_email: String(l.admin_email ?? ''),
      action: String(l.action ?? ''),
      target_type: String(l.target_type ?? ''),
      target_id: String(l.target_id ?? ''),
      summary: String(l.summary ?? ''),
      created_at: String(l.created_at),
    }));
  } catch {
    return [];
  }
}
