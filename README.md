# Zuno Kios Web App (SaaS)

Aplikasi pembukuan & manajemen konter pulsa Zuno Kios berbasis **Next.js (App Router) + TypeScript + Supabase (PostgreSQL)**.

## Menjalankan di Lokal

1. Salin `.env.example` menjadi `.env.local` dan isi kredensial Supabase.
2. Instal dependensi dan jalankan dev server:
   ```bash
   npm install
   npm run dev
   ```

## Struktur Proyek

- `src/app/(marketing)`: Halaman publik (landing page & harga paket langganan).
- `src/app/(auth)`: Halaman login & registrasi.
- `src/app/(dashboard)/dashboard`: Halaman aplikasi utama (ringkasan, transaksi, produk, layanan, billing).
- `src/app/api`: Endpoint server (`/api/health`, `/api/webhooks/payment`).
- `src/lib`: Klien Supabase (`client`, `server`, `admin`), env helper, dan auth guard.
- `src/modules`: Tipe dan logika bisnis per domain (`transaksi`, `produk`, `layanan`, `billing`).
- `src/components`: Komponen UI reusable.
- `public/assets`: Logo, ikon PWA, dan 24 ikon layanan konter.
- `supabase/migrations`: Skema SQL (`001`–`009` lama + `010`–`011` draft SaaS multi-tenant & billing).

## Deploy

- **Vercel**: Langsung hubungkan repo dan set environment variables dari `.env.example`.
- **VPS / Docker**: `next.config.ts` sudah memakai `output: 'standalone'` sehingga siap di-containerize dan dipindah ke VPS kapan saja.
