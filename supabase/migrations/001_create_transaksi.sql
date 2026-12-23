-- Tabel transaksi konter (sudah diterapkan ke project Supabase zunokios).
create table public.transaksi (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tgl date not null,
  jenis text not null check (jenis in ('penjualan', 'pengeluaran')),
  kategori text not null check (char_length(kategori) between 1 and 60),
  ket text not null default '' check (char_length(ket) <= 80),
  harga numeric(14,0) not null check (harga > 0),
  modal numeric(14,0) not null default 0 check (modal >= 0),
  contoh boolean not null default false,
  created_at timestamptz not null default now(),
  check (jenis = 'penjualan' or modal = 0),
  check (modal <= harga)
);

create index transaksi_user_tgl_idx on public.transaksi (user_id, tgl desc);

alter table public.transaksi enable row level security;

create policy "transaksi_select_own" on public.transaksi
  for select to authenticated using (user_id = (select auth.uid()));
create policy "transaksi_insert_own" on public.transaksi
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "transaksi_update_own" on public.transaksi
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "transaksi_delete_own" on public.transaksi
  for delete to authenticated using (user_id = (select auth.uid()));
