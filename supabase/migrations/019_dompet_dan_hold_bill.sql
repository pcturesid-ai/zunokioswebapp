-- Migrasi 019: Multi-Dompet, Mutasi Saldo, Hold Bill & Nota Gabungan
-- 1. Tabel dompet (sumber modal & penerima pembayaran)
create table if not exists public.dompet (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nama text not null check (char_length(nama) between 1 and 50),
  tipe text not null default 'server'
    check (tipe in ('tunai', 'server', 'bank', 'ewallet')),
  saldo numeric(16,0) not null default 0,
  is_default_terima boolean not null default false,
  is_default_modal boolean not null default false,
  aktif boolean not null default true,
  urutan integer not null default 0,
  created_at timestamptz not null default now(),
  constraint dompet_user_nama_unique unique (user_id, nama)
);

-- 2. Tabel dompet_mutasi (catatan pindah saldo, tambah modal, tarik pribadi, opname, transaksi)
create table if not exists public.dompet_mutasi (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tgl date not null default current_date,
  jenis text not null
    check (jenis in ('pindah_saldo', 'tambah_modal', 'tarik_pribadi', 'penyesuaian', 'transaksi', 'hapus_transaksi')),
  dari_dompet_id bigint,
  ke_dompet_id bigint,
  nominal numeric(16,0) not null check (nominal >= 0),
  biaya_admin numeric(16,0) not null default 0 check (biaya_admin >= 0),
  transaksi_id bigint,
  kode_nota text check (kode_nota is null or char_length(kode_nota) <= 40),
  ket text not null default '' check (char_length(ket) <= 120),
  created_at timestamptz not null default now(),
  constraint dompet_mutasi_dari_dompet_id_fkey foreign key (dari_dompet_id) references public.dompet(id) on delete set null,
  constraint dompet_mutasi_ke_dompet_id_fkey foreign key (ke_dompet_id) references public.dompet(id) on delete set null,
  constraint dompet_mutasi_transaksi_id_fkey foreign key (transaksi_id) references public.transaksi(id) on delete set null
);

-- 3. Tabel hold_bills (nota tertahan cloud per user)
create table if not exists public.hold_bills (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nama_pelanggan text not null check (char_length(nama_pelanggan) between 1 and 60),
  catatan text not null default '' check (char_length(catatan) <= 120),
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Perluas tabel transaksi dengan kode_nota, nama_pelanggan, dompet_modal_id, dompet_terima_id
alter table public.transaksi
  add column if not exists kode_nota text
    check (kode_nota is null or char_length(kode_nota) <= 40),
  add column if not exists nama_pelanggan text
    check (nama_pelanggan is null or char_length(nama_pelanggan) <= 60),
  add column if not exists dompet_modal_id bigint,
  add column if not exists dompet_terima_id bigint;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'transaksi_dompet_modal_id_fkey'
  ) then
    alter table public.transaksi
      add constraint transaksi_dompet_modal_id_fkey
      foreign key (dompet_modal_id) references public.dompet(id) on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'transaksi_dompet_terima_id_fkey'
  ) then
    alter table public.transaksi
      add constraint transaksi_dompet_terima_id_fkey
      foreign key (dompet_terima_id) references public.dompet(id) on delete set null;
  end if;
end $$;

-- 5. RPC atomik SECURITY INVOKER untuk menyesuaikan saldo dompet
create or replace function public.adjust_dompet_saldo(
  p_dompet_id bigint,
  p_delta numeric
)
returns numeric
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_new_saldo numeric;
begin
  if p_dompet_id is null or p_delta = 0 then
    return null;
  end if;
  update public.dompet
  set saldo = saldo + p_delta
  where id = p_dompet_id
    and user_id = (select auth.uid())
  returning saldo into v_new_saldo;
  return v_new_saldo;
end;
$$;

revoke all on function public.adjust_dompet_saldo(bigint, numeric) from public, anon;
grant execute on function public.adjust_dompet_saldo(bigint, numeric) to authenticated;

-- 6. Indeks FK & filter
create index if not exists dompet_user_urutan_idx
  on public.dompet (user_id, urutan asc, id asc);

create index if not exists dompet_mutasi_user_created_idx
  on public.dompet_mutasi (user_id, created_at desc);
create index if not exists dompet_mutasi_dari_dompet_idx
  on public.dompet_mutasi (dari_dompet_id) where dari_dompet_id is not null;
create index if not exists dompet_mutasi_ke_dompet_idx
  on public.dompet_mutasi (ke_dompet_id) where ke_dompet_id is not null;
create index if not exists dompet_mutasi_transaksi_id_idx
  on public.dompet_mutasi (transaksi_id) where transaksi_id is not null;

create index if not exists hold_bills_user_updated_idx
  on public.hold_bills (user_id, updated_at desc);

create index if not exists transaksi_kode_nota_idx
  on public.transaksi (user_id, kode_nota) where kode_nota is not null;
create index if not exists transaksi_dompet_modal_id_idx
  on public.transaksi (dompet_modal_id) where dompet_modal_id is not null;
create index if not exists transaksi_dompet_terima_id_idx
  on public.transaksi (dompet_terima_id) where dompet_terima_id is not null;

-- 7. Hak akses & RLS initplan ((select auth.uid()))
alter table public.dompet enable row level security;
grant select, insert, update, delete on public.dompet to authenticated;

drop policy if exists "dompet_select_own" on public.dompet;
create policy "dompet_select_own" on public.dompet
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "dompet_insert_own" on public.dompet;
create policy "dompet_insert_own" on public.dompet
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "dompet_update_own" on public.dompet;
create policy "dompet_update_own" on public.dompet
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
drop policy if exists "dompet_delete_own" on public.dompet;
create policy "dompet_delete_own" on public.dompet
  for delete to authenticated using (user_id = (select auth.uid()));

alter table public.dompet_mutasi enable row level security;
grant select, insert, update, delete on public.dompet_mutasi to authenticated;

drop policy if exists "dompet_mutasi_select_own" on public.dompet_mutasi;
create policy "dompet_mutasi_select_own" on public.dompet_mutasi
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "dompet_mutasi_insert_own" on public.dompet_mutasi;
create policy "dompet_mutasi_insert_own" on public.dompet_mutasi
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "dompet_mutasi_update_own" on public.dompet_mutasi;
create policy "dompet_mutasi_update_own" on public.dompet_mutasi
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
drop policy if exists "dompet_mutasi_delete_own" on public.dompet_mutasi;
create policy "dompet_mutasi_delete_own" on public.dompet_mutasi
  for delete to authenticated using (user_id = (select auth.uid()));

alter table public.hold_bills enable row level security;
grant select, insert, update, delete on public.hold_bills to authenticated;

drop policy if exists "hold_bills_select_own" on public.hold_bills;
create policy "hold_bills_select_own" on public.hold_bills
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "hold_bills_insert_own" on public.hold_bills;
create policy "hold_bills_insert_own" on public.hold_bills
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "hold_bills_update_own" on public.hold_bills;
create policy "hold_bills_update_own" on public.hold_bills
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
drop policy if exists "hold_bills_delete_own" on public.hold_bills;
create policy "hold_bills_delete_own" on public.hold_bills
  for delete to authenticated using (user_id = (select auth.uid()));
