-- Migrasi 018: Stok Unit Berseri (SN Voucher / Kartu Perdana / IMEI)
-- 1. Perluas batas karakter kolom transaksi.nomor dari 30 ke 60 agar muat barcode/SN/IMEI
do $$
declare
  r record;
begin
  for r in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'transaksi'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%nomor%'
  loop
    execute format('alter table public.transaksi drop constraint if exists %I', r.conname);
  end loop;
end $$;

alter table public.transaksi
  add constraint transaksi_nomor_check
  check (nomor is null or char_length(nomor) <= 60);

-- 2. Tabel stok_unit untuk melacak setiap keping voucher, perdana, atau IMEI
create table if not exists public.stok_unit (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  produk_id bigint not null references public.produk(id) on delete cascade,
  kode_sn text not null check (char_length(kode_sn) between 3 and 50),
  jenis_kode text not null default 'sn_voucher'
    check (jenis_kode in ('sn_voucher', 'kartu_perdana', 'imei')),
  status text not null default 'ready'
    check (status in ('blank', 'ready', 'sold')),
  modal_unit numeric(14,0) not null default 0 check (modal_unit >= 0),
  harga_jual_unit numeric(14,0)
    check (harga_jual_unit is null or harga_jual_unit > 0),
  catatan text not null default '' check (char_length(catatan) <= 120),
  injected_at timestamptz,
  sold_at timestamptz,
  transaksi_id bigint references public.transaksi(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint stok_unit_user_kode_unique unique (user_id, kode_sn)
);

-- 3. Indeks filter & foreign key
create index if not exists stok_unit_user_status_idx
  on public.stok_unit (user_id, status, created_at desc);

create index if not exists stok_unit_produk_status_idx
  on public.stok_unit (produk_id, status);

create index if not exists stok_unit_transaksi_id_idx
  on public.stok_unit (transaksi_id)
  where transaksi_id is not null;

-- 4. Hak akses & RLS teroptimasi (initplan (select auth.uid()))
alter table public.stok_unit enable row level security;
grant select, insert, update, delete on public.stok_unit to authenticated;

drop policy if exists "stok_unit_select_own" on public.stok_unit;
create policy "stok_unit_select_own" on public.stok_unit
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "stok_unit_insert_own" on public.stok_unit;
create policy "stok_unit_insert_own" on public.stok_unit
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.produk p
      where p.id = produk_id and p.user_id = (select auth.uid())
    )
  );

drop policy if exists "stok_unit_update_own" on public.stok_unit;
create policy "stok_unit_update_own" on public.stok_unit
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.produk p
      where p.id = produk_id and p.user_id = (select auth.uid())
    )
  );

drop policy if exists "stok_unit_delete_own" on public.stok_unit;
create policy "stok_unit_delete_own" on public.stok_unit
  for delete to authenticated
  using (user_id = (select auth.uid()));
