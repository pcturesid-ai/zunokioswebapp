-- Pengaturan tarif admin Transfer Bank berdasarkan rentang nominal transfer
create table if not exists public.tarif_transfer_bank (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  min_nominal bigint not null check (min_nominal >= 0),
  max_nominal bigint not null check (max_nominal >= min_nominal),
  tarif_admin bigint not null check (tarif_admin >= 0),
  modal_admin bigint not null default 0 check (modal_admin >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_tarif_transfer_bank_user_min
  on public.tarif_transfer_bank (user_id, min_nominal);

alter table public.tarif_transfer_bank enable row level security;

create policy "tarif_trf_select_own" on public.tarif_transfer_bank
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "tarif_trf_insert_own" on public.tarif_transfer_bank
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "tarif_trf_update_own" on public.tarif_transfer_bank
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "tarif_trf_delete_own" on public.tarif_transfer_bank
  for delete to authenticated
  using (user_id = (select auth.uid()));
