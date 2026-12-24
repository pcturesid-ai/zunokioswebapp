-- Daftar layanan milik tiap pengguna, diisi dan dihapus manual dari dashboard.
create table if not exists public.layanan (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nama text not null check (char_length(nama) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (user_id, nama)
);

alter table public.layanan enable row level security;

create policy "layanan_select_own" on public.layanan
  for select to authenticated using (user_id = auth.uid());
create policy "layanan_insert_own" on public.layanan
  for insert to authenticated with check (user_id = auth.uid());
create policy "layanan_delete_own" on public.layanan
  for delete to authenticated using (user_id = auth.uid());
