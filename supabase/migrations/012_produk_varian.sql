-- Tambah kolom varian pada produk (mis. "10.000", "15.000", "50.000")
-- sehingga struktur produk menjadi: Kategori -> Nama Produk -> Varian.
alter table public.produk
  add column if not exists varian text
  check (varian is null or char_length(varian) <= 60);
