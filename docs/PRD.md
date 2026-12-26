# Product Requirements Document (PRD) — Zuno Kios SaaS

**Versi:** 1.0  
**Status:** Disetujui untuk Pengembangan MVP  
**Stack:** Next.js (App Router) + TypeScript + Tailwind CSS + Supabase (PostgreSQL)  
**Target Deploy:** Vercel + Supabase (siap migrasi ke VPS via Docker `standalone` & `pg_dump`)

---

## 1. Ringkasan Produk

**Zuno Kios** adalah aplikasi **pembukuan dan kasir khusus konter pulsa, paket data, dan PPOB** berbasis web (mobile-first, bisa diinstal sebagai PWA).  
Aplikasi ini dirancang agar pemilik konter dapat mencatat transaksi harian dengan cepat, memantau omzet dan laba bersih, mengelola kasbon pelanggan, serta mengatur kasir—dengan tampilan familiar bergaya aplikasi PPOB menggunakan warna brand Zuno Kios (**Biru `#0059AD`** dan **Kuning `#FFC107`**).

### Batasan Ruang Lingkup (Non-Goals V1)
- **Tidak ada** tembak pulsa/PPOB otomatis via API vendor H2H (murni pembukuan & kasir).
- **Tidak ada** payment gateway otomatis (Midtrans/Xendit/Tripay) di V1; pembayaran langganan menggunakan konfirmasi manual via WhatsApp.

---

## 2. Target Pengguna & Hak Akses (Role)

| Peran | Deskripsi | Hak Akses |
| :--- | :--- | :--- |
| **Owner Kios** | Pemilik konter yang berlangganan | Akses penuh: Dashboard omzet & laba, kelola transaksi, modal & harga jual produk, kasbon, tambah/hapus kasir, kalender & ekspor laporan, serta billing. |
| **Kasir** | Karyawan penjaga konter | Catat transaksi penjualan & kasbon, lihat katalog & harga jual, cetak/bagikan struk. **Tidak bisa** melihat modal/laba bersih, menghapus transaksi lama, atau mengubah pengaturan kios/billing. |
| **Super Admin (Pemilik SaaS)** | Pengelola platform Zuno Kios | Mengaktifkan dan memperpanjang masa aktif langganan kios setelah konfirmasi pembayaran via WhatsApp. |

---

## 3. Model Bisnis & Langganan

- **Model Paket:** **Satu Harga (All-in-One)** — **Rp 35.000 / bulan** per kios (semua fitur terbuka tanpa batasan jumlah produk atau transaksi).
- **Masa Uji Coba (Trial):** 14 hari gratis sejak kios dibuat.
- **Alur Pembayaran & Perpanjangan (V1 Manual WhatsApp):**
  1. Di halaman `/dashboard/billing`, Owner melihat status paket (`Trial` / `Aktif` / `Kedaluwarsa`) dan tanggal berakhir.
  2. Owner menekan tombol **Perpanjang via WhatsApp** yang otomatis membuka WhatsApp admin dengan format pesan berisi *Nama Kios*, *Email*, dan *ID Kios*.
  3. Setelah transfer dikonfirmasi, Super Admin memperpanjang `current_period_end` (+30 hari) di database/panel admin.
  4. Jika masa aktif habis (`past_due` / expired), kios masuk mode *read-only* (tetap bisa melihat data lama, tapi tidak bisa tambah transaksi baru sampai diperpanjang).

---

## 4. Fitur Utama MVP (V1)

### 4.1 Autentikasi & Multi-Tenant Kios
- Daftar akun baru (otomatis membuat `kios` dan `kios_members` sebagai `owner`, serta `subscription` trial 14 hari).
- Login & Logout dengan Supabase Auth.
- Manajemen anggota kios: Owner dapat menambahkan/mengundang akun Kasir ke kiosnya.

### 4.2 Home Dashboard (Gaya PPOB Mobile-First)
- Header biru Zuno Kios (`#0059AD`) dengan sapaan nama kios & tombol pintas.
- Kartu ringkasan mengambang:
  - **Omzet Hari Ini** (dengan tombol sembunyikan/tampilkan nominal) & **Laba Hari Ini** (khusus Owner).
  - 3 tombol cepat: **Rekap**, **Catat**, **Produk**.
- Grid ikon layanan populer (`/assets/icons/*.png`) yang langsung mengarah ke form input transaksi layanan tersebut.
- Grafik omzet & laba 7 hari terakhir serta daftar transaksi terbaru.

### 4.3 Kasir & Transaksi (Pengalaman Seperti Aplikasi Pulsa Asli)
- Mode **Penjualan** & **Pengeluaran**.
- **Alur Transaksi Cepat:**
  1. Pilih layanan dari Home (mis. `Pulsa Reguler`, `Paket Data`, `Token Listrik`).
  2. Ketik **Nomor HP / ID Pelanggan** — sistem otomatis mendeteksi operator dari prefix nomor HP Indonesia (Telkomsel, XL, Axis, Indosat, Tri, Smartfren).
  3. Pilih **Nama Produk** (mis. `Pulsa Telkomsel`) lalu tap kartu **Varian** (`10.000`, `15.000`, `50.000`) yang langsung menampilkan harga jual.
  4. Konfirmasi pembayaran (**Lunas** atau **Kasbon**), lalu simpan.
- **Struk Transaksi:**
  - Cetak struk ke printer thermal Bluetooth (Web Bluetooth API) / Print PDF browser.
  - Tombol **Bagikan Struk ke WhatsApp** dengan format rapi (Nama Kios, Tanggal, Layanan, Nomor Tujuan, Harga).

### 4.4 Catatan Hutang / Kasbon Pelanggan
- Daftar transaksi berstatus `Kasbon` lengkap dengan nama pelanggan & nomor HP.
- Ringkasan total piutang belum lunas.
- Tombol **Tandai Lunas / Catat Cicilan** dengan riwayat pembayaran.

### 4.5 Katalog Produk, Layanan & Operator
- Kelola daftar layanan/kategori (termasuk preset 24 layanan standar konter) dan operator.
- Struktur katalog produk berhierarki rapi:
  - **Kategori (Layanan):** mis. `Pulsa Reguler`, `Paket Data`, `Token Listrik`.
  - **Nama Produk:** mis. `Pulsa Telkomsel`, `Freedom Internet`, `Token PLN`.
  - **Varian:** mis. `10.000`, `15.000`, `25.000`, `50.000` (masing-masing memiliki harga jual, modal, kode produk, dan status aktif/nonaktif).
- Tampilan katalog mengelompokkan varian di bawah **Nama Produk** agar mudah dicari dan dipilih saat transaksi.
- Edit & hapus produk/varian.

### 4.6 Kalender Transaksi & Ekspor Laporan
- Tampilan **Kalender Bulanan**: klik tanggal tertentu untuk melihat daftar transaksi, omzet, pengeluaran, dan laba pada tanggal tersebut.
- **Ekspor Laporan:** unduh laporan bulanan/rentang tanggal ke format **Excel (`.xlsx` / `.csv`)** dan **PDF** siap cetak.

---

## 5. Rencana Skema Database Tambahan

Melanjutkan migrasi `001`–`011` yang sudah ada:
- Menghubungkan tabel `transaksi`, `produk`, `operator`, dan `layanan` ke `kios_id` agar Owner dan Kasir dalam satu kios berbagi data yang sama dengan RLS berbasis keanggotaan `kios_members`.
- Menambahkan tabel `kasbon_payments` (atau kolom `status_bayar`, `pelanggan_nama`, `pelanggan_hp`, `dibayar` pada `transaksi`) untuk fitur kasbon.
- Menyesuaikan tabel `plans` menjadi paket tunggal Rp 35.000/bulan + alur `trialing` 14 hari otomatis.

---

## 6. Roadmap Pengerjaan Bertahap

1. **Fase 1 — Penyesuaian Database & Billing WhatsApp:**
   - Update skema `plans` (1 paket Rp 35rb/bln) + auto-trial 14 hari saat buat kios.
   - Tambahkan tombol **Perpanjang via WhatsApp** di `/dashboard/billing` & halaman `/pricing`.
2. **Fase 2 — Struk Transaksi (Print PDF / Bluetooth & Share WhatsApp):**
   - Modal/halaman struk setelah transaksi berhasil dicatat.
3. **Fase 3 — Catatan Kasbon / Hutang Pelanggan:**
   - Opsi `Lunas` vs `Kasbon` saat input transaksi + halaman khusus kelola pelunasan kasbon.
4. **Fase 4 — Multi-Kasir (Owner vs Kasir) & Edit Transaksi/Produk:**
   - Pembatasan akses kasir (sembunyikan modal & laba) + halaman kelola tim kasir + fitur edit data.
5. **Fase 5 — Kalender Transaksi & Ekspor Laporan (Excel/PDF):**
   - Halaman kalender interaktif dan tombol download laporan.
