-- Draft migrasi SaaS: Tenant (Kios) & Anggota (Owner/Kasir)
create table if not exists public.kios (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(nama) between 1 and 80),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.kios_members (
  kios_id uuid not null references public.kios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'kasir')),
  created_at timestamptz not null default now(),
  primary key (kios_id, user_id)
);

alter table public.kios enable row level security;
alter table public.kios_members enable row level security;

create policy "kios_select_member" on public.kios
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.kios_members m
      where m.kios_id = kios.id and m.user_id = (select auth.uid())
    )
  );

create policy "kios_insert_owner" on public.kios
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "kios_update_owner" on public.kios
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "kios_members_select_own" on public.kios_members
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "kios_members_insert_owner" on public.kios_members
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.kios k
      where k.id = kios_id and k.owner_id = (select auth.uid())
    )
  );
