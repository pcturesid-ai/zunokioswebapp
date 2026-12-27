import Link from 'next/link';

const FEATURES = [
  'Semua 24+ layanan konter & PPOB terbuka',
  'Katalog produk & varian tanpa batas',
  'Deteksi operator otomatis (standar Serpul)',
  'Rekap omzet, modal, laba bersih & grafik 7 hari',
  'Kalender transaksi interaktif & ekspor CSV/Excel',
  'Kirim struk rapi ke WhatsApp & cetak PDF',
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#F3F6FA] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <img src="/assets/logo-left-tag.png" alt="Zuno Kios" className="h-9 w-auto" />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 sm:text-sm"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-transparent bg-[#0059AD] px-4 py-2 text-xs font-bold text-white hover:bg-[#004587] sm:text-sm"
            >
              Coba Gratis
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <div className="text-center">
          <span className="inline-block rounded-full bg-[#EEF4FB] px-3.5 py-1 text-xs font-bold text-[#0059AD]">
            Satu Harga · Tanpa Biaya Tersembunyi
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
            Langganan Simpel untuk Kontermu
          </h1>
          <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
            Nikmati uji coba gratis 14 hari penuh sebelum mulai berlangganan bulanan.
          </p>
        </div>

        <div className="mt-10 overflow-hidden rounded-3xl border-2 border-[#0059AD] bg-white shadow-lg shadow-slate-200/70">
          <div className="bg-gradient-to-r from-[#0059AD] to-[#004182] p-6 text-white sm:flex sm:items-center sm:justify-between sm:p-8">
            <div>
              <span className="inline-block rounded-full bg-[#FFC107] px-3 py-0.5 text-[11px] font-extrabold uppercase text-slate-900">
                Full Access
              </span>
              <h2 className="mt-2 text-2xl font-extrabold">Paket Zuno Kios</h2>
              <p className="mt-1 text-xs text-blue-100">
                Semua fitur kasir, produk, rekap, dan laporan bulanan
              </p>
            </div>

            <div className="mt-4 sm:mt-0 sm:text-right">
              <p className="text-3xl font-extrabold sm:text-4xl">Rp 35.000</p>
              <p className="text-xs text-blue-100">per bulan / kios</p>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <ul className="grid grid-cols-1 gap-3 text-sm text-slate-700 sm:grid-cols-2">
              {FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-600">
                    ✓
                  </span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="flex-1 rounded-2xl bg-[#0059AD] px-6 py-3.5 text-center text-sm font-extrabold text-white shadow-sm transition hover:bg-[#004587] active:scale-[0.98]"
              >
                Mulai Trial Gratis 14 Hari
              </Link>
              <Link
                href="/login"
                className="rounded-2xl border border-slate-200 px-6 py-3.5 text-center text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Sudah Punya Akun
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
