-- Nomor tujuan (nomor HP/meter/ID pelanggan) untuk setiap transaksi penjualan.
alter table public.transaksi
  add column if not exists nomor text
  check (nomor is null or char_length(nomor) <= 30);
