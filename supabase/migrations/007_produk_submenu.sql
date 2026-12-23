-- Submenu paket di dalam kategori, mis. "Freedom Internet Harian" di kategori "Isi Ulang Kuota".
-- Nama produk berisi varian, mis. "5 Hari", "7 Hari".
alter table public.produk
  add column if not exists submenu text
  check (submenu is null or char_length(submenu) <= 60);
