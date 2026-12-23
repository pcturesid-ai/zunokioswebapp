# Pembukuan Zuno Kios

Aplikasi pembukuan harian untuk konter pulsa Zuno Kios: catat penjualan layanan (pulsa, paket data, token listrik, dan lainnya), pengeluaran, lalu pantau omzet, laba, grafik 7 hari, dan kalender transaksi.

## Menjalankan

Ini situs statis tanpa build. Buka `index.html` di browser, atau hosting seperti GitHub Pages atau Vercel dengan root di folder ini.

## Penyimpanan data

Data disimpan di `localStorage` browser yang dipakai. Data tidak ikut ke perangkat lain. Versi online penuh dengan database belum dibuat.

## Struktur (MVC)

- `index.html`: markup halaman dan urutan pemanggilan script.
- `css/style.css`: seluruh gaya, termasuk warna brand dan mode gelap.
- `js/model.js`: **Model**. Data transaksi, penyimpanan `localStorage`, dan perhitungan omzet, laba, serta pengeluaran. Tidak menyentuh DOM.
- `js/view.js`: **View**. Menyusun dan menampilkan kartu ringkasan, grafik, daftar, kalender, dan form.
- `js/controller.js`: **Controller**. Menangani klik, isian form, filter, undo, dan navigasi, lalu memanggil Model dan View.
- `js/app.js`: titik masuk. Menjalankan View lalu Controller.
- `assets/logo-*.png`: logo Zuno Kios dari file asli, sudah diperkecil.
- `assets/icons/*.png`: ikon layanan untuk pilihan kategori dan daftar transaksi.

Warna brand: biru `#0059AD` dan kuning `#FFC107`.
