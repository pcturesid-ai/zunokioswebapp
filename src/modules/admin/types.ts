export type AdminRole = 'super_admin' | 'support';
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled';
export type InvoiceStatus = 'pending' | 'paid' | 'expired' | 'failed';
export type AnnouncementVariant = 'info' | 'warning' | 'promo' | 'maintenance';

export interface AdminActionState {
  error?: string;
  success?: string;
}

export interface AdminDailyTrendPoint {
  tgl: string;
  tx_count: number;
  gmv_idr: number;
  paid_idr: number;
  new_kios: number;
}

export interface AdminExpiringKios {
  kios_id: string;
  kios_nama: string;
  no_wa: string;
  is_suspended: boolean;
  owner_email: string;
  status: SubscriptionStatus;
  current_period_end: string | null;
  plan_name: string;
  monthly_price_idr: number;
  days_left: number;
}

export interface AdminOverviewData {
  total_kios: number;
  suspended_kios: number;
  active_kios: number;
  trial_kios: number;
  expired_kios: number;
  total_users: number;
  new_users_7d: number;
  mrr_idr: number;
  revenue_month_idr: number;
  revenue_total_idr: number;
  pending_invoices_count: number;
  platform_tx_total: number;
  platform_tx_today: number;
  platform_gmv_total: number;
  platform_gmv_month: number;
  platform_produk_total: number;
  daily_trend: AdminDailyTrendPoint[];
  expiring_soon: AdminExpiringKios[];
}

export interface AdminTenantRow {
  kios_id: string;
  nama: string;
  owner_id: string;
  no_wa: string;
  catatan_admin: string;
  is_suspended: boolean;
  created_at: string;
  owner_email: string;
  owner_last_login: string | null;
  subscription_id: string | null;
  plan_id: string | null;
  plan_code: string;
  plan_name: string;
  monthly_price_idr: number;
  sub_status: SubscriptionStatus;
  current_period_end: string | null;
  days_left: number;
  member_count: number;
  produk_count: number;
  tx_count: number;
  gmv_idr: number;
  last_tx_tgl: string | null;
}

export interface AdminUserKiosMembership {
  kios_id: string;
  nama: string;
  role: 'owner' | 'kasir';
}

export interface AdminUserRow {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  admin_role: AdminRole | null;
  kios_list: AdminUserKiosMembership[];
}

export interface AdminInvoiceRow {
  id: string;
  kios_id: string;
  subscription_id: string;
  amount_idr: number;
  status: InvoiceStatus;
  metode_bayar: string;
  catatan: string;
  payment_gateway_ref: string | null;
  paid_at: string | null;
  approved_by: string | null;
  created_at: string;
  kios_nama: string;
  owner_email: string;
  plan_name: string;
}

export interface AdminPlanRow {
  id: string;
  code: string;
  name: string;
  monthly_price_idr: number;
  max_kasir: number;
  max_produk: number;
  description: string;
  trial_days: number;
  is_active: boolean;
  created_at: string;
}

export interface PlatformSettings {
  id: number;
  platform_name: string;
  admin_whatsapp: string;
  default_price_idr: number;
  default_trial_days: number;
  payment_bank_name: string;
  payment_account_number: string;
  payment_account_holder: string;
  allow_registration: boolean;
  updated_at: string;
}

export interface PlatformAnnouncement {
  id: number;
  title: string;
  body: string;
  variant: AnnouncementVariant;
  is_active: boolean;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface AdminAuditLog {
  id: number;
  admin_user_id: string | null;
  admin_email: string;
  action: string;
  target_type: string;
  target_id: string;
  summary: string;
  created_at: string;
}
