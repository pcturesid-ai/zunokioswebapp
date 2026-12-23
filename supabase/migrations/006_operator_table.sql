-- Daftar operator milik tiap pengguna, diisi dan dihapus manual dari dashboard.
create table if not exists public.operator (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nama text not null check (char_length(nama) between 1 and 30),
  created_at timestamptz not null default now(),
  unique (user_id, nama)
);

alter table public.operator enable row level security;

create policy "operator_select_own" on public.operator
  for select to authenticated using (user_id = auth.uid());
create policy "operator_insert_own" on public.operator
  for insert to authenticated with check (user_id = auth.uid());
create policy "operator_delete_own" on public.operator
  for delete to authenticated using (user_id = auth.uid());
