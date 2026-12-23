create table public.produk (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nama text not null check (char_length(nama) between 1 and 80),
  kategori text not null check (char_length(kategori) between 1 and 40),
  harga_jual numeric(14,0) not null check (harga_jual > 0),
  modal numeric(14,0) not null default 0 check (modal >= 0 and modal <= harga_jual),
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.produk enable row level security;

create policy "produk_select_own" on public.produk for select to authenticated using (user_id = auth.uid());
create policy "produk_insert_own" on public.produk for insert to authenticated with check (user_id = auth.uid());
create policy "produk_update_own" on public.produk for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "produk_delete_own" on public.produk for delete to authenticated using (user_id = auth.uid());
