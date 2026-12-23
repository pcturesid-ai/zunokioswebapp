-- Operator (provider) untuk setiap produk, mis. Telkomsel, XL, Axis, Indosat.
-- Dipakai untuk mengelompokkan banyak nominal di dalam satu layanan.
alter table public.produk
  add column if not exists operator text
  check (operator is null or char_length(operator) <= 30);
