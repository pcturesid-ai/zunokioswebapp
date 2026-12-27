-- Migrasi 016: Hardening Keamanan & Performa Database
-- 1. Cabut akses EXECUTE dari anon/public pada seluruh fungsi SECURITY DEFINER (dan dari authenticated untuk fungsi trigger)
-- 2. Sinkronisasi policy operator_update_own + optimasi (select auth.uid()) di produk, operator, layanan
-- 3. Hilangkan multiple permissive SELECT policy di public.plans
-- 4. Tambahkan covering index untuk seluruh foreign key yang belum terindeks

-- 1. Hardening hak eksekusi fungsi SECURITY DEFINER
revoke all on function public.handle_new_kios_subscription() from public, anon, authenticated;

revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

revoke all on function public.admin_log_action(text, text, text, text) from public, anon;
grant execute on function public.admin_log_action(text, text, text, text) to authenticated;

revoke all on function public.admin_get_overview() from public, anon;
grant execute on function public.admin_get_overview() to authenticated;

revoke all on function public.admin_list_tenants() from public, anon;
grant execute on function public.admin_list_tenants() to authenticated;

revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

revoke all on function public.admin_list_invoices() from public, anon;
grant execute on function public.admin_list_invoices() to authenticated;

revoke all on function public.admin_extend_or_update_subscription(uuid, uuid, text, integer, timestamptz, boolean, numeric, text, text, text) from public, anon;
grant execute on function public.admin_extend_or_update_subscription(uuid, uuid, text, integer, timestamptz, boolean, numeric, text, text, text) to authenticated;

revoke all on function public.admin_update_kios_meta(uuid, text, text, text, boolean) from public, anon;
grant execute on function public.admin_update_kios_meta(uuid, text, text, text, boolean) to authenticated;

revoke all on function public.admin_confirm_or_cancel_invoice(uuid, text, integer) from public, anon;
grant execute on function public.admin_confirm_or_cancel_invoice(uuid, text, integer) to authenticated;

revoke all on function public.admin_add_platform_admin(text, text) from public, anon;
grant execute on function public.admin_add_platform_admin(text, text) to authenticated;

revoke all on function public.admin_remove_platform_admin(uuid) from public, anon;
grant execute on function public.admin_remove_platform_admin(uuid) to authenticated;

-- 2. Optimasi RLS initplan ((select auth.uid())) & sinkronisasi operator_update_own
drop policy if exists "produk_select_own" on public.produk;
create policy "produk_select_own" on public.produk
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "produk_insert_own" on public.produk;
create policy "produk_insert_own" on public.produk
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "produk_update_own" on public.produk;
create policy "produk_update_own" on public.produk
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "produk_delete_own" on public.produk;
create policy "produk_delete_own" on public.produk
  for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "operator_select_own" on public.operator;
create policy "operator_select_own" on public.operator
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "operator_insert_own" on public.operator;
create policy "operator_insert_own" on public.operator
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy "operator_update_own" on public.operator;
create policy "operator_update_own" on public.operator
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "operator_delete_own" on public.operator;
create policy "operator_delete_own" on public.operator
  for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "layanan_select_own" on public.layanan;
create policy "layanan_select_own" on public.layanan
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "layanan_insert_own" on public.layanan;
create policy "layanan_insert_own" on public.layanan
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "layanan_delete_own" on public.layanan;
create policy "layanan_delete_own" on public.layanan
  for delete to authenticated using (user_id = (select auth.uid()));

-- 3. Hilangkan multiple permissive SELECT policy di public.plans
drop policy if exists "plans_admin_all" on public.plans;

drop policy if exists "plans_admin_insert" on public.plans;
create policy "plans_admin_insert" on public.plans
  for insert to authenticated
  with check (public.is_platform_admin());

drop policy if exists "plans_admin_update" on public.plans;
create policy "plans_admin_update" on public.plans
  for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "plans_admin_delete" on public.plans;
create policy "plans_admin_delete" on public.plans
  for delete to authenticated
  using (public.is_platform_admin());

-- 4. Covering index untuk foreign key yang belum terindeks
create index if not exists idx_produk_user_id
  on public.produk (user_id);

create index if not exists idx_kios_owner_id
  on public.kios (owner_id);

create index if not exists idx_kios_members_user_id
  on public.kios_members (user_id);

create index if not exists idx_subscriptions_plan_id
  on public.subscriptions (plan_id);

create index if not exists idx_invoices_kios_id
  on public.invoices (kios_id);

create index if not exists idx_invoices_subscription_id
  on public.invoices (subscription_id);

create index if not exists idx_invoices_approved_by
  on public.invoices (approved_by);

create index if not exists idx_admin_audit_logs_admin_user_id
  on public.admin_audit_logs (admin_user_id);

create index if not exists idx_platform_announcements_created_by
  on public.platform_announcements (created_by);
