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
    title: 'Catat Transaksi Sekejap',
    desc: 'Input penjualan pulsa, token, hingga pengeluaran konter lengkap dengan nomor tujuan dan perhitungan laba otomatis.',
  },
  {
    title: 'Katalog Produk & Harga Vendor',
    desc: 'Kelola ribuan varian produk per operator, kode vendor, modal, dan harga jual dalam satu tempat yang rapi.',
  },
  {
    title: 'Pantau Omzet & Laba 7 Hari',
    desc: 'Lihat grafik perkembangan omzet harian, total laba bersih bulan berjalan, dan sembunyikan nominal saat di depan pelanggan.',
  },
];

export default function MarketingHomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <Link href="/" className="flex items-center gap-2">
            <img src="/assets/logo-left-tag.png" alt="Zuno Kios" className="h-9 w-auto" />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 sm:flex">
            <a href="#fitur" className="hover:text-brand-blue">
              Fitur
            </a>
            <Link href="/pricing" className="hover:text-brand-blue">
              Harga
            </Link>
            <Link href="/dashboard" className="hover:text-brand-blue">
              Dashboard
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-transparent bg-brand-blue px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-blue-dark sm:text-sm"
            >
              Daftar Gratis
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-blue/20 bg-brand-blue/5 px-3.5 py-1 text-xs font-semibold text-brand-blue">
            ⚡ Pembukuan Konter Pulsa &amp; PPOB Modern
          </span>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Kelola Omzet &amp; Laba Konter{' '}
            <span className="text-brand-blue">Tanpa Ribet</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            Zuno Kios membantu pemilik konter pulsa, paket data, dan PPOB mencatat
            transaksi harian, memantau modal serta laba bersih, dan mengelola produk
            dalam satu aplikasi yang ringan di HP maupun laptop.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className="w-full rounded-xl border border-transparent bg-brand-blue px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue-dark sm:w-auto"
            >
              Mulai Gratis Sekarang
            </Link>
            <Link
              href="/pricing"
              className="w-full rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:w-auto"
            >
              Lihat Paket Langganan
            </Link>
          </div>
        </div>

        {/* Service Icons Strip */}
        <div className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <p className="text-center text-xs font-semibold uppercase tracking-wider text-slate-400">
            Mendukung Berbagai Layanan Konter Populer
          </p>
          <div className="mt-5 grid grid-cols-4 gap-4 sm:grid-cols-8">
            {FEATURED_SERVICES.map((svc) => (
              <div key={svc.name} className="flex flex-col items-center gap-2 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 p-2 ring-1 ring-slate-100">
                  <img
                    src={svc.icon}
                    alt={svc.name}
                    className="h-8 w-8 object-contain"
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-600">{svc.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="fitur" className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Dirancang Khusus untuk Operasional Konter
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Tidak perlu lagi hitung manual di buku tulis atau spreadsheet yang berantakan.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 transition hover:border-brand-blue/30 hover:bg-white hover:shadow-xs"
              >
                <div className="mb-3 h-2 w-10 rounded-full bg-brand-yellow" />
                <h3 className="text-base font-bold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Zuno Kios. Pembukuan Konter Pulsa &amp; PPOB.</p>
          <div className="flex gap-4">
            <Link href="/pricing" className="hover:text-slate-800">
              Harga
            </Link>
            <Link href="/login" className="hover:text-slate-800">
              Masuk
            </Link>
            <Link href="/register" className="hover:text-slate-800">
              Daftar
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
