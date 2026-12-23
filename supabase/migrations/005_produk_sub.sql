-- Kategori paket di dalam operator, mis. "Freedom Internet", "Indosat Data", "Mini Freedom".
-- Dipakai untuk mengelompokkan paket di halaman layanan.
alter table public.produk
  add column if not exists sub text
  check (sub is null or char_length(sub) <= 60);
