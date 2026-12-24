-- Data vendor (opsional) untuk tiap produk: kode produk kita, kode di vendor, harga vendor, dan markup.
alter table public.produk
  add column if not exists kode_produk text check (char_length(kode_produk) <= 30),
  add column if not exists kode_vendor text check (char_length(kode_vendor) <= 30),
  add column if not exists harga_vendor numeric(14,0) check (harga_vendor >= 0),
  add column if not exists markup numeric(14,0) check (markup >= 0);
