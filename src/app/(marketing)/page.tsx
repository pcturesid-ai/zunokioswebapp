import Link from 'next/link';

const FEATURED_SERVICES = [
  { name: 'Pulsa Reguler', icon: '/assets/icons/pulsa-reguler.png' },
  { name: 'Paket Data', icon: '/assets/icons/paket-data.png' },
  { name: 'Token Listrik', icon: '/assets/icons/token-listrik.png' },
  { name: 'Uang Digital', icon: '/assets/icons/uang-digital.png' },
  { name: 'Trf Bank', icon: '/assets/icons/trf-bank.png' },
  { name: 'BPJS', icon: '/assets/icons/bpjs.png' },
  { name: 'PDAM', icon: '/assets/icons/pdam.png' },
  { name: 'Voucher Gosok', icon: '/assets/icons/voucher-gosok.png' },
];

const FEATURES = [
  {
    title: 'Kasir Ala Aplikasi Pulsa',
    desc: 'Ketik nomor HP pelanggan, operator terdeteksi otomatis, lalu pilih varian produk tanpa ribet.',
  },
  {
    title: 'Omzet & Laba Bersih Otomatis',
    desc: 'Setiap transaksi langsung menghitung modal dan laba bersih harian, lengkap dengan grafik 7 hari & kalender.',
  },
  {
    title: 'Struk WhatsApp & Ekspor CSV',
    desc: 'Kirim struk rapi ke WhatsApp pelanggan dalam satu ketukan dan unduh rekap bulanan kapan saja.',
  },
];

export default function MarketingHomePage() {
  return (
    <div className="min-h-screen bg-[#F3F6FA] text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <img src="/assets/logo-left-tag.png" alt="Zuno Kios" className="h-9 w-auto" />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 sm:flex">
            <a href="#fitur" className="hover:text-[#0059AD]">
              Fitur
            </a>
            <Link href="/pricing" className="hover:text-[#0059AD]">
              Harga
            </Link>
            <Link href="/dashboard" className="hover:text-[#0059AD]">
              Dashboard
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 active:scale-95 sm:text-sm"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-transparent bg-[#0059AD] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#004587] active:scale-95 sm:text-sm"
            >
              Coba Gratis
            </Link>
          </div>
        </div>
      </header>

      {/* Hero with Blue Gradient */}
      <section className="bg-gradient-to-br from-[#0059AD] via-[#004B94] to-[#00366E] pb-16 pt-10 text-white sm:pb-20 sm:pt-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 lg:grid-cols-12">
          <div className="text-center lg:col-span-7 lg:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-[#FFC107]">
              ⚡ Pembukuan Konter Pulsa &amp; PPOB
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Catat Penjualan Konter{' '}
              <span className="text-[#FFC107]">Sekejap &amp; Rapi</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-blue-100 sm:text-base lg:mx-0">
              Kelola transaksi pulsa, paket data, token PLN, hingga pengeluaran konter
              dengan deteksi operator otomatis, laporan laba bersih, dan kirim struk
              langsung ke WhatsApp.
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                href="/register"
                className="w-full rounded-2xl border border-transparent bg-[#FFC107] px-6 py-3.5 text-center text-sm font-extrabold text-slate-900 shadow-sm transition hover:brightness-95 active:scale-95 sm:w-auto"
              >
                Coba Gratis 14 Hari
              </Link>
              <Link
                href="/pricing"
                className="w-full rounded-2xl border border-white/30 bg-white/10 px-6 py-3.5 text-center text-sm font-bold text-white transition hover:bg-white/20 active:scale-95 sm:w-auto"
              >
                Lihat Harga (Rp 35rb/bln)
              </Link>
            </div>
          </div>

          {/* App Mockup Preview */}
          <div className="mx-auto w-full max-w-sm lg:col-span-5">
            <div className="rounded-3xl bg-white p-4 text-slate-900 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Omzet Hari Ini</p>
                  <p className="text-xl font-extrabold text-slate-900">Rp 1.485.000</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-medium text-slate-400">Laba Bersih</p>
                  <p className="text-xl font-extrabold text-[#0059AD]">Rp 184.500</p>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between rounded-2xl bg-[#F3F6FA] px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">Pulsa Telkomsel 10.000</p>
                    <p className="text-[11px] text-slate-500">0812••••7890 · LUNAS</p>
                  </div>
                  <span className="text-xs font-extrabold text-[#0059AD]">Rp 12.000</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-[#F3F6FA] px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">Token PLN 50.000</p>
                    <p className="text-[11px] text-slate-500">1412••••567 · LUNAS</p>
                  </div>
                  <span className="text-xs font-extrabold text-[#0059AD]">Rp 52.500</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Service Strip */}
      <section className="mx-auto -mt-8 max-w-6xl px-4">
        <div className="rounded-3xl bg-white p-5 shadow-md shadow-slate-200/70 sm:p-6">
          <p className="text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Mendukung 24+ Layanan Konter &amp; PPOB
          </p>
          <div className="mt-4 grid grid-cols-4 gap-4 sm:grid-cols-8">
            {FEATURED_SERVICES.map((svc) => (
              <div key={svc.name} className="flex flex-col items-center gap-1.5 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF4FB] p-2.5">
                  <img src={svc.icon} alt={svc.name} className="h-7 w-7 object-contain" />
                </div>
                <span className="text-[11px] font-semibold text-slate-700">{svc.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="fitur" className="mx-auto max-w-6xl px-4 py-14 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Dibuat Khusus untuk Operasional Konter
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Ringan dibuka dari HP maupun laptop, tanpa perlu catat manual di buku.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
            >
              <div className="mb-3 h-1.5 w-10 rounded-full bg-[#FFC107]" />
              <h3 className="text-base font-extrabold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Zuno Kios. Pembukuan Konter Pulsa &amp; PPOB.</p>
          <div className="flex gap-5 font-semibold">
            <Link href="/pricing" className="hover:text-[#0059AD]">
              Harga
            </Link>
            <Link href="/login" className="hover:text-[#0059AD]">
              Masuk
            </Link>
            <Link href="/register" className="hover:text-[#0059AD]">
              Daftar
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
