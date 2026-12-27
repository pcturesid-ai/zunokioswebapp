-- Migrasi 015: Platform Super Admin Panel, Pengaturan SaaS, Pengumuman & Audit Log
-- Semua akses lintas-tenant di /admin menggunakan SECURITY DEFINER RPC + is_platform_admin()
-- agar kebijakan RLS tenant (transaksi, produk, dll.) tetap terisolasi saat admin memakai /dashboard.

-- 1. Tabel platform_admins
create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'super_admin' check (role in ('super_admin', 'support')),
  created_at timestamptz not null default now()
);

insert into public.platform_admins (user_id, email, role)
select id, coalesce(email, ''), 'super_admin'
from auth.users
where lower(email) in ('ibnudzakysuroso@gmail.com', 'ibnubrokoli6@gmail.com')
on conflict (user_id) do nothing;

-- 2. Helper pengecekan Super Admin (SECURITY DEFINER agar aman dipakai di RLS tanpa rekursi)
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.platform_admins where user_id = auth.uid()
  );
$$;

revoke all on function public.is_platform_admin() from public;
grant execute on function public.is_platform_admin() to authenticated;

-- 3. Penambahan kolom pada kios, plans, dan invoices
alter table public.kios
  add column if not exists is_suspended boolean not null default false,
  add column if not exists catatan_admin text not null default '',
  add column if not exists no_wa text not null default '';

alter table public.plans drop constraint if exists plans_code_check;
alter table public.plans add constraint plans_code_check check (char_length(code) between 2 and 32);

alter table public.plans
  add column if not exists description text not null default '',
  add column if not exists trial_days integer not null default 14 check (trial_days >= 0),
  add column if not exists is_active boolean not null default true;

update public.plans
set
  name = 'Zuno Kios Full Access',
  monthly_price_idr = 35000,
  max_kasir = 10,
  max_produk = 100000,
  trial_days = 14,
  description = 'Semua fitur kasir, produk, rekap, struk WA & laporan tanpa batas',
  is_active = true
where code = 'pro';

update public.plans
set description = 'Paket dasar gratis untuk mencoba fitur utama Zuno Kios'
where code = 'free' and description = '';

update public.plans
set description = 'Paket skala besar multi-kasir untuk jaringan konter'
where code = 'juragan' and description = '';

alter table public.invoices
  add column if not exists metode_bayar text not null default 'Transfer Manual / WA',
  add column if not exists catatan text not null default '',
  add column if not exists approved_by uuid references auth.users(id) on delete set null;

-- 4. Tabel platform_settings (singleton id = 1)
create table if not exists public.platform_settings (
  id integer primary key default 1 check (id = 1),
  platform_name text not null default 'Zuno Kios',
  admin_whatsapp text not null default '6281234567890',
  default_price_idr numeric(14,0) not null default 35000 check (default_price_idr >= 0),
  default_trial_days integer not null default 14 check (default_trial_days >= 0),
  payment_bank_name text not null default 'BRI / BCA / QRIS',
  payment_account_number text not null default '',
  payment_account_holder text not null default 'Admin Zuno Kios',
  allow_registration boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id)
values (1)
on conflict (id) do nothing;

-- 5. Tabel platform_announcements
create table if not exists public.platform_announcements (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 1000),
  variant text not null default 'info' check (variant in ('info', 'warning', 'promo', 'maintenance')),
  is_active boolean not null default true,
  expires_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 6. Tabel admin_audit_logs
create table if not exists public.admin_audit_logs (
  id bigint generated always as identity primary key,
  admin_user_id uuid references auth.users(id) on delete set null,
  admin_email text not null default '',
  action text not null,
  target_type text not null default '',
  target_id text not null default '',
  summary text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created_at
  on public.admin_audit_logs (created_at desc);

-- 7. Backfill kios_members untuk kios lama yang belum memiliki owner membership
insert into public.kios_members (kios_id, user_id, role)
select k.id, k.owner_id, 'owner'
from public.kios k
where not exists (
  select 1 from public.kios_members m
  where m.kios_id = k.id and m.user_id = k.owner_id
)
on conflict (kios_id, user_id) do nothing;

-- 8. Trigger auto-subscription trial untuk setiap kios baru
create or replace function public.handle_new_kios_subscription()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_plan_id uuid;
  v_trial_days integer;
begin
  select id into v_plan_id
  from public.plans
  where code = 'pro'
  limit 1;

  if v_plan_id is null then
    select id into v_plan_id
    from public.plans
    where is_active = true
    order by monthly_price_idr asc
    limit 1;
  end if;

  select default_trial_days into v_trial_days
  from public.platform_settings
  where id = 1;

  v_trial_days := coalesce(v_trial_days, 14);

  if v_plan_id is not null then
    insert into public.subscriptions (kios_id, plan_id, status, current_period_end)
    values (new.id, v_plan_id, 'trialing', now() + make_interval(days => v_trial_days))
    on conflict (kios_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_kios_init_subscription on public.kios;
create trigger trg_kios_init_subscription
  after insert on public.kios
  for each row execute function public.handle_new_kios_subscription();

-- Backfill subscriptions untuk kios yang sudah ada
insert into public.subscriptions (kios_id, plan_id, status, current_period_end)
select
  k.id,
  coalesce(
    (select id from public.plans where code = 'pro' limit 1),
    (select id from public.plans order by monthly_price_idr asc limit 1)
  ),
  'trialing',
  greatest(k.created_at + interval '14 days', now() + interval '14 days')
from public.kios k
where not exists (
  select 1 from public.subscriptions s where s.kios_id = k.id
)
and exists (select 1 from public.plans)
on conflict (kios_id) do nothing;

-- 9. RLS Policies untuk tabel platform / admin
alter table public.platform_admins enable row level security;
alter table public.platform_settings enable row level security;
alter table public.platform_announcements enable row level security;
alter table public.admin_audit_logs enable row level security;

drop policy if exists "platform_admins_select_own_or_admin" on public.platform_admins;
create policy "platform_admins_select_own_or_admin" on public.platform_admins
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_platform_admin());

drop policy if exists "platform_admins_insert_admin" on public.platform_admins;
create policy "platform_admins_insert_admin" on public.platform_admins
  for insert to authenticated
  with check (public.is_platform_admin());

drop policy if exists "platform_admins_update_admin" on public.platform_admins;
create policy "platform_admins_update_admin" on public.platform_admins
  for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "platform_admins_delete_admin" on public.platform_admins;
create policy "platform_admins_delete_admin" on public.platform_admins
  for delete to authenticated
  using (public.is_platform_admin());

drop policy if exists "platform_settings_select_all" on public.platform_settings;
create policy "platform_settings_select_all" on public.platform_settings
  for select to anon, authenticated
  using (true);

drop policy if exists "platform_settings_insert_admin" on public.platform_settings;
create policy "platform_settings_insert_admin" on public.platform_settings
  for insert to authenticated
  with check (public.is_platform_admin());

drop policy if exists "platform_settings_update_admin" on public.platform_settings;
create policy "platform_settings_update_admin" on public.platform_settings
  for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "platform_announcements_select" on public.platform_announcements;
create policy "platform_announcements_select" on public.platform_announcements
  for select to authenticated
  using (is_active = true or public.is_platform_admin());

drop policy if exists "platform_announcements_insert_admin" on public.platform_announcements;
create policy "platform_announcements_insert_admin" on public.platform_announcements
  for insert to authenticated
  with check (public.is_platform_admin());

drop policy if exists "platform_announcements_update_admin" on public.platform_announcements;
create policy "platform_announcements_update_admin" on public.platform_announcements
  for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "platform_announcements_delete_admin" on public.platform_announcements;
create policy "platform_announcements_delete_admin" on public.platform_announcements
  for delete to authenticated
  using (public.is_platform_admin());

drop policy if exists "admin_audit_logs_select_admin" on public.admin_audit_logs;
create policy "admin_audit_logs_select_admin" on public.admin_audit_logs
  for select to authenticated
  using (public.is_platform_admin());

drop policy if exists "admin_audit_logs_insert_admin" on public.admin_audit_logs;
create policy "admin_audit_logs_insert_admin" on public.admin_audit_logs
  for insert to authenticated
  with check (public.is_platform_admin());

drop policy if exists "plans_admin_all" on public.plans;
create policy "plans_admin_all" on public.plans
  for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- 10. SECURITY DEFINER RPC Functions untuk Super Admin

-- 10.1 Log audit action
create or replace function public.admin_log_action(
  p_action text,
  p_target_type text,
  p_target_id text,
  p_summary text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text;
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: hanya Super Admin.';
  end if;

  select coalesce(email, '') into v_email
  from auth.users
  where id = auth.uid();

  insert into public.admin_audit_logs (admin_user_id, admin_email, action, target_type, target_id, summary)
  values (auth.uid(), coalesce(v_email, ''), p_action, coalesce(p_target_type, ''), coalesce(p_target_id, ''), p_summary);
end;
$$;

revoke all on function public.admin_log_action(text, text, text, text) from public;
grant execute on function public.admin_log_action(text, text, text, text) to authenticated;

-- 10.2 Ringkasan KPI, tren 14 hari, dan antrean segera jatuh tempo
create or replace function public.admin_get_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_month_start date := date_trunc('month', v_today::timestamp)::date;
  v_result jsonb;
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: hanya Super Admin.';
  end if;

  select jsonb_build_object(
    'total_kios', (select count(*) from public.kios),
    'suspended_kios', (select count(*) from public.kios where is_suspended = true),
    'active_kios', (
      select count(*)
      from public.kios k
      join public.subscriptions s on s.kios_id = k.id
      where k.is_suspended = false
        and s.status = 'active'
        and s.current_period_end > now()
    ),
    'trial_kios', (
      select count(*)
      from public.kios k
      join public.subscriptions s on s.kios_id = k.id
      where k.is_suspended = false
        and s.status = 'trialing'
        and s.current_period_end > now()
    ),
    'expired_kios', (
      select count(*)
      from public.kios k
      left join public.subscriptions s on s.kios_id = k.id
      where k.is_suspended = false
        and (
          s.id is null
          or s.status in ('past_due', 'canceled')
          or s.current_period_end <= now()
        )
    ),
    'total_users', (select count(*) from auth.users),
    'new_users_7d', (
      select count(*) from auth.users where created_at >= now() - interval '7 days'
    ),
    'mrr_idr', coalesce((
      select sum(p.monthly_price_idr)
      from public.kios k
      join public.subscriptions s on s.kios_id = k.id
      join public.plans p on p.id = s.plan_id
      where k.is_suspended = false
        and s.status = 'active'
        and s.current_period_end > now()
    ), 0),
    'revenue_month_idr', coalesce((
      select sum(amount_idr)
      from public.invoices
      where status = 'paid'
        and (coalesce(paid_at, created_at) at time zone 'Asia/Jakarta')::date >= v_month_start
    ), 0),
    'revenue_total_idr', coalesce((
      select sum(amount_idr) from public.invoices where status = 'paid'
    ), 0),
    'pending_invoices_count', (
      select count(*) from public.invoices where status = 'pending'
    ),
    'platform_tx_total', (select count(*) from public.transaksi),
    'platform_tx_today', (select count(*) from public.transaksi where tgl = v_today),
    'platform_gmv_total', coalesce((
      select sum(harga) from public.transaksi where jenis = 'penjualan'
    ), 0),
    'platform_gmv_month', coalesce((
      select sum(harga) from public.transaksi where jenis = 'penjualan' and tgl >= v_month_start
    ), 0),
    'platform_produk_total', (select count(*) from public.produk),
    'daily_trend', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'tgl', to_char(d.day, 'YYYY-MM-DD'),
          'tx_count', coalesce(tx.tx_count, 0),
          'gmv_idr', coalesce(tx.gmv_idr, 0),
          'paid_idr', coalesce(inv.paid_idr, 0),
          'new_kios', coalesce(nk.new_kios, 0)
        )
        order by d.day asc
      )
      from generate_series(v_today - 13, v_today, interval '1 day') as d(day)
      left join (
        select
          tgl,
          count(*) as tx_count,
          sum(case when jenis = 'penjualan' then harga else 0 end) as gmv_idr
        from public.transaksi
        where tgl >= v_today - 13
        group by tgl
      ) tx on tx.tgl = d.day::date
      left join (
        select
          (coalesce(paid_at, created_at) at time zone 'Asia/Jakarta')::date as day,
          sum(amount_idr) as paid_idr
        from public.invoices
        where status = 'paid'
          and (coalesce(paid_at, created_at) at time zone 'Asia/Jakarta')::date >= v_today - 13
        group by 1
      ) inv on inv.day = d.day::date
      left join (
        select
          (created_at at time zone 'Asia/Jakarta')::date as day,
          count(*) as new_kios
        from public.kios
        where (created_at at time zone 'Asia/Jakarta')::date >= v_today - 13
        group by 1
      ) nk on nk.day = d.day::date
    ), '[]'::jsonb),
    'expiring_soon', coalesce((
      select jsonb_agg(row_to_json(q))
      from (
        select
          k.id as kios_id,
          k.nama as kios_nama,
          k.no_wa,
          k.is_suspended,
          coalesce(u.email, '') as owner_email,
          coalesce(s.status, 'past_due') as status,
          s.current_period_end,
          coalesce(p.name, 'Tanpa Paket') as plan_name,
          coalesce(p.monthly_price_idr, 35000) as monthly_price_idr,
          case
            when s.current_period_end is null then -999
            else floor(extract(epoch from (s.current_period_end - now())) / 86400)::int
          end as days_left
        from public.kios k
        left join auth.users u on u.id = k.owner_id
        left join public.subscriptions s on s.kios_id = k.id
        left join public.plans p on p.id = s.plan_id
        where k.is_suspended = true
          or s.id is null
          or s.status in ('past_due', 'canceled')
          or s.current_period_end <= now() + interval '5 days'
        order by k.is_suspended desc, s.current_period_end asc nulls first
        limit 10
      ) q
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.admin_get_overview() from public;
grant execute on function public.admin_get_overview() to authenticated;

-- 10.3 Daftar semua tenant (kios) lengkap dengan statistik penggunaan
create or replace function public.admin_list_tenants()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_result jsonb;
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: hanya Super Admin.';
  end if;

  select coalesce(jsonb_agg(row_to_json(q) order by q.created_at desc), '[]'::jsonb)
  into v_result
  from (
    select
      k.id as kios_id,
      k.nama,
      k.owner_id,
      k.no_wa,
      k.catatan_admin,
      k.is_suspended,
      k.created_at,
      coalesce(u.email, '') as owner_email,
      u.last_sign_in_at as owner_last_login,
      s.id as subscription_id,
      s.plan_id,
      coalesce(p.code, 'pro') as plan_code,
      coalesce(p.name, 'Belum Ada Paket') as plan_name,
      coalesce(p.monthly_price_idr, 35000) as monthly_price_idr,
      coalesce(s.status, 'past_due') as sub_status,
      s.current_period_end,
      case
        when s.current_period_end is null then -999
        else floor(extract(epoch from (s.current_period_end - now())) / 86400)::int
      end as days_left,
      coalesce(mc.member_count, 1) as member_count,
      coalesce(pc.produk_count, 0) as produk_count,
      coalesce(tc.tx_count, 0) as tx_count,
      coalesce(tc.gmv_idr, 0) as gmv_idr,
      tc.last_tx_tgl
    from public.kios k
    left join auth.users u on u.id = k.owner_id
    left join public.subscriptions s on s.kios_id = k.id
    left join public.plans p on p.id = s.plan_id
    left join (
      select kios_id, count(*) as member_count
      from public.kios_members
      group by kios_id
    ) mc on mc.kios_id = k.id
    left join (
      select user_id, count(*) as produk_count
      from public.produk
      group by user_id
    ) pc on pc.user_id = k.owner_id
    left join (
      select
        user_id,
        count(*) as tx_count,
        sum(case when jenis = 'penjualan' then harga else 0 end) as gmv_idr,
        max(tgl) as last_tx_tgl
      from public.transaksi
      group by user_id
    ) tc on tc.user_id = k.owner_id
  ) q;

  return v_result;
end;
$$;

revoke all on function public.admin_list_tenants() from public;
grant execute on function public.admin_list_tenants() to authenticated;

-- 10.4 Daftar semua pengguna auth.users
create or replace function public.admin_list_users()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_result jsonb;
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: hanya Super Admin.';
  end if;

  select coalesce(jsonb_agg(row_to_json(q) order by q.created_at desc), '[]'::jsonb)
  into v_result
  from (
    select
      u.id,
      coalesce(u.email, '') as email,
      u.created_at,
      u.last_sign_in_at,
      u.email_confirmed_at,
      pa.role as admin_role,
      coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'kios_id', k.id,
            'nama', k.nama,
            'role', coalesce(km.role, 'owner')
          )
        )
        from (
          select k2.id, k2.nama, km2.role
          from public.kios k2
          left join public.kios_members km2
            on km2.kios_id = k2.id and km2.user_id = u.id
          where k2.owner_id = u.id or km2.user_id = u.id
        ) k
      ), '[]'::jsonb) as kios_list
    from auth.users u
    left join public.platform_admins pa on pa.user_id = u.id
  ) q;

  return v_result;
end;
$$;

revoke all on function public.admin_list_users() from public;
grant execute on function public.admin_list_users() to authenticated;

-- 10.5 Daftar semua invoice pembayaran
create or replace function public.admin_list_invoices()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_result jsonb;
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: hanya Super Admin.';
  end if;

  select coalesce(jsonb_agg(row_to_json(q) order by q.created_at desc), '[]'::jsonb)
  into v_result
  from (
    select
      i.id,
      i.kios_id,
      i.subscription_id,
      i.amount_idr,
      i.status,
      i.metode_bayar,
      i.catatan,
      i.payment_gateway_ref,
      i.paid_at,
      i.approved_by,
      i.created_at,
      coalesce(k.nama, 'Kios Dihapus') as kios_nama,
      coalesce(u.email, '') as owner_email,
      coalesce(p.name, '-') as plan_name
    from public.invoices i
    left join public.kios k on k.id = i.kios_id
    left join auth.users u on u.id = k.owner_id
    left join public.subscriptions s on s.id = i.subscription_id
    left join public.plans p on p.id = s.plan_id
    order by i.created_at desc
    limit 300
  ) q;

  return v_result;
end;
$$;

revoke all on function public.admin_list_invoices() from public;
grant execute on function public.admin_list_invoices() to authenticated;

-- 10.6 Perpanjang / ubah langganan & opsional catat invoice
create or replace function public.admin_extend_or_update_subscription(
  p_kios_id uuid,
  p_plan_id uuid,
  p_status text,
  p_add_days integer,
  p_custom_end timestamptz,
  p_record_invoice boolean,
  p_amount_idr numeric,
  p_metode_bayar text,
  p_catatan text,
  p_invoice_status text default 'paid'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_existing public.subscriptions%rowtype;
  v_kios_nama text;
  v_sub_id uuid;
  v_plan_id uuid;
  v_new_end timestamptz;
  v_effective_status text;
  v_should_advance boolean;
  v_inv_status text := coalesce(nullif(p_invoice_status, ''), 'paid');
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: hanya Super Admin.';
  end if;

  if p_status not in ('trialing', 'active', 'past_due', 'canceled') then
    raise exception 'Status langganan tidak valid.';
  end if;

  if v_inv_status not in ('pending', 'paid', 'expired', 'failed') then
    raise exception 'Status invoice tidak valid.';
  end if;

  select nama into v_kios_nama from public.kios where id = p_kios_id;
  if v_kios_nama is null then
    raise exception 'Kios tidak ditemukan.';
  end if;

  select * into v_existing from public.subscriptions where kios_id = p_kios_id;

  v_plan_id := coalesce(p_plan_id, v_existing.plan_id, (select id from public.plans where code = 'pro' limit 1), (select id from public.plans limit 1));
  if v_plan_id is null then
    raise exception 'Belum ada paket langganan di database.';
  end if;

  v_should_advance := (not coalesce(p_record_invoice, false)) or (v_inv_status = 'paid');

  if v_should_advance then
    v_effective_status := p_status;
    if p_custom_end is not null then
      v_new_end := p_custom_end;
    elsif coalesce(p_add_days, 0) > 0 then
      v_new_end := greatest(coalesce(v_existing.current_period_end, now()), now()) + make_interval(days => p_add_days);
    elsif coalesce(p_add_days, 0) < 0 then
      v_new_end := coalesce(v_existing.current_period_end, now()) + make_interval(days => p_add_days);
    else
      v_new_end := coalesce(v_existing.current_period_end, now() + interval '14 days');
    end if;

    if v_existing.id is null then
      insert into public.subscriptions (kios_id, plan_id, status, current_period_end)
      values (p_kios_id, v_plan_id, v_effective_status, v_new_end)
      returning id into v_sub_id;
    else
      update public.subscriptions
      set plan_id = v_plan_id,
          status = v_effective_status,
          current_period_end = v_new_end
      where id = v_existing.id
      returning id into v_sub_id;
    end if;
  else
    -- Invoice masih pending/expired/failed: jangan perpanjang masa aktif dulu
    if v_existing.id is null then
      v_new_end := now();
      insert into public.subscriptions (kios_id, plan_id, status, current_period_end)
      values (p_kios_id, v_plan_id, 'past_due', v_new_end)
      returning id into v_sub_id;
    else
      v_sub_id := v_existing.id;
      v_new_end := v_existing.current_period_end;
    end if;
  end if;

  if coalesce(p_record_invoice, false) then
    insert into public.invoices (
      kios_id,
      subscription_id,
      amount_idr,
      status,
      metode_bayar,
      catatan,
      paid_at,
      approved_by
    )
    values (
      p_kios_id,
      v_sub_id,
      greatest(coalesce(p_amount_idr, 0), 0),
      v_inv_status,
      coalesce(nullif(trim(p_metode_bayar), ''), 'Transfer Manual / WA'),
      coalesce(trim(p_catatan), ''),
      case when v_inv_status = 'paid' then now() else null end,
      case when v_inv_status = 'paid' then auth.uid() else null end
    );
  end if;

  perform public.admin_log_action(
    case when coalesce(p_record_invoice, false) then 'subscription_invoice' else 'subscription_update' end,
    'kios',
    p_kios_id::text,
    format(
      'Kios "%s": %s%s',
      v_kios_nama,
      case
        when not v_should_advance then format('buat invoice %s Rp %s', v_inv_status, coalesce(p_amount_idr, 0))
        when coalesce(p_add_days, 0) > 0 then format('perpanjang +%s hari (%s)', p_add_days, v_effective_status)
        else format('ubah status ke %s', v_effective_status)
      end,
      case when coalesce(p_record_invoice, false) and v_should_advance then format(' + invoice lunas Rp %s', coalesce(p_amount_idr, 0)) else '' end
    )
  );

  return jsonb_build_object('ok', true, 'current_period_end', v_new_end, 'subscription_id', v_sub_id);
end;
$$;

revoke all on function public.admin_extend_or_update_subscription(uuid, uuid, text, integer, timestamptz, boolean, numeric, text, text, text) from public;
grant execute on function public.admin_extend_or_update_subscription(uuid, uuid, text, integer, timestamptz, boolean, numeric, text, text, text) to authenticated;

-- 10.7 Update metadata & status suspend kios
create or replace function public.admin_update_kios_meta(
  p_kios_id uuid,
  p_nama text,
  p_no_wa text,
  p_catatan_admin text,
  p_is_suspended boolean
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_clean_nama text := trim(coalesce(p_nama, ''));
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: hanya Super Admin.';
  end if;

  if char_length(v_clean_nama) < 1 or char_length(v_clean_nama) > 80 then
    raise exception 'Nama kios harus 1–80 karakter.';
  end if;

  update public.kios
  set nama = v_clean_nama,
      no_wa = trim(coalesce(p_no_wa, '')),
      catatan_admin = trim(coalesce(p_catatan_admin, '')),
      is_suspended = coalesce(p_is_suspended, false)
  where id = p_kios_id;

  if not found then
    raise exception 'Kios tidak ditemukan.';
  end if;

  perform public.admin_log_action(
    'kios_update',
    'kios',
    p_kios_id::text,
    format('Update kios "%s" (suspend=%s)', v_clean_nama, coalesce(p_is_suspended, false))
  );
end;
$$;

revoke all on function public.admin_update_kios_meta(uuid, text, text, text, boolean) from public;
grant execute on function public.admin_update_kios_meta(uuid, text, text, text, boolean) to authenticated;

-- 10.8 Konfirmasi / batalkan invoice pending
create or replace function public.admin_confirm_or_cancel_invoice(
  p_invoice_id uuid,
  p_new_status text,
  p_add_days integer default 30
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_inv public.invoices%rowtype;
  v_kios_nama text;
  v_days integer := greatest(coalesce(p_add_days, 30), 1);
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: hanya Super Admin.';
  end if;

  if p_new_status not in ('paid', 'expired', 'failed', 'pending') then
    raise exception 'Status invoice tidak valid.';
  end if;

  select * into v_inv from public.invoices where id = p_invoice_id;
  if v_inv.id is null then
    raise exception 'Invoice tidak ditemukan.';
  end if;

  select coalesce(nama, 'Kios') into v_kios_nama from public.kios where id = v_inv.kios_id;

  update public.invoices
  set status = p_new_status,
      paid_at = case when p_new_status = 'paid' then coalesce(paid_at, now()) else paid_at end,
      approved_by = case when p_new_status = 'paid' then auth.uid() else approved_by end
  where id = p_invoice_id;

  if p_new_status = 'paid' and v_inv.status <> 'paid' then
    update public.subscriptions
    set status = 'active',
        current_period_end = greatest(current_period_end, now()) + make_interval(days => v_days)
    where id = v_inv.subscription_id;
  end if;

  perform public.admin_log_action(
    'invoice_resolve',
    'invoice',
    p_invoice_id::text,
    format('Invoice kios "%s" (Rp %s) diubah ke %s%s', v_kios_nama, v_inv.amount_idr, p_new_status, case when p_new_status = 'paid' and v_inv.status <> 'paid' then format(' (+%s hari)', v_days) else '' end)
  );
end;
$$;

revoke all on function public.admin_confirm_or_cancel_invoice(uuid, text, integer) from public;
grant execute on function public.admin_confirm_or_cancel_invoice(uuid, text, integer) to authenticated;

-- 10.9 Tambah Super Admin / Support berdasarkan email terdaftar
create or replace function public.admin_add_platform_admin(
  p_email text,
  p_role text default 'super_admin'
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_clean_email text := lower(trim(coalesce(p_email, '')));
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: hanya Super Admin.';
  end if;

  if p_role not in ('super_admin', 'support') then
    raise exception 'Role admin tidak valid.';
  end if;

  select id into v_user_id from auth.users where lower(email) = v_clean_email limit 1;
  if v_user_id is null then
    raise exception 'Email % belum terdaftar di sistem.', v_clean_email;
  end if;

  insert into public.platform_admins (user_id, email, role)
  values (v_user_id, v_clean_email, p_role)
  on conflict (user_id) do update
    set email = excluded.email,
        role = excluded.role;

  perform public.admin_log_action(
    'admin_add',
    'user',
    v_user_id::text,
    format('Menetapkan %s sebagai %s', v_clean_email, p_role)
  );
end;
$$;

revoke all on function public.admin_add_platform_admin(text, text) from public;
grant execute on function public.admin_add_platform_admin(text, text) to authenticated;

-- 10.10 Hapus admin platform (larang hapus diri sendiri)
create or replace function public.admin_remove_platform_admin(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text;
begin
  if not public.is_platform_admin() then
    raise exception 'Akses ditolak: hanya Super Admin.';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'Tidak dapat menghapus akses admin akun sendiri.';
  end if;

  select email into v_email from public.platform_admins where user_id = p_user_id;
  if v_email is null then
    raise exception 'Admin tidak ditemukan.';
  end if;

  delete from public.platform_admins where user_id = p_user_id;

  perform public.admin_log_action(
    'admin_remove',
    'user',
    p_user_id::text,
    format('Mencabut akses admin dari %s', v_email)
  );
end;
$$;

revoke all on function public.admin_remove_platform_admin(uuid) from public;
grant execute on function public.admin_remove_platform_admin(uuid) to authenticated;
