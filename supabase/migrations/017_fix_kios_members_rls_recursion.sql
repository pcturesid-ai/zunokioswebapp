-- Migrasi 017: Perbaikan infinite recursion pada RLS policy kios & kios_members
-- Penyebab: kios_select_member membaca kios_members, sedangkan kios_members_insert_owner membaca kios.
-- Solusi: Gunakan helper SECURITY DEFINER untuk memutus siklus evaluasi RLS.

create or replace function public.is_kios_owner(p_kios_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.kios
    where id = p_kios_id and owner_id = auth.uid()
  );
$$;

create or replace function public.is_kios_member(p_kios_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.kios_members
    where kios_id = p_kios_id and user_id = auth.uid()
  );
$$;

revoke all on function public.is_kios_owner(uuid) from public, anon;
grant execute on function public.is_kios_owner(uuid) to authenticated;

revoke all on function public.is_kios_member(uuid) from public, anon;
grant execute on function public.is_kios_member(uuid) to authenticated;

drop policy if exists "kios_select_member" on public.kios;
create policy "kios_select_member" on public.kios
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or public.is_kios_member(id)
  );

drop policy if exists "kios_members_insert_owner" on public.kios_members;
create policy "kios_members_insert_owner" on public.kios_members
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.is_kios_owner(kios_id)
  );
