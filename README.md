# Pembukuan Zuno Kios

Aplikasi pembukuan harian untuk konter pulsa Zuno Kios: catat penjualan layanan (pulsa, paket data, token listrik, dan lainnya), pengeluaran, lalu pantau omzet, laba, grafik 7 hari, dan kalender transaksi.

## Menjalankan

Ini situs statis tanpa build. Buka `index.html` di browser, atau hosting seperti GitHub Pages atau Vercel dengan root di folder ini.

## Penyimpanan data

Data disimpan di `localStorage` browser yang dipakai. Data tidak ikut ke perangkat lain. Versi online penuh dengan database belum dibuat.

## Struktur

- `index.html`: seluruh aplikasi (HTML, CSS, JS dalam satu file).
- `assets/logo-*.png`: logo Zuno Kios dari file asli, sudah diperkecil.
- `assets/icons/*.png`: ikon layanan yang dipakai di pilihan kategori dan daftar transaksi.
- Warna brand: biru `#0059AD` dan kuning `#FFC107`.
