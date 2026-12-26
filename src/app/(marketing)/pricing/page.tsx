import Link from 'next/link';

const PLANS = [
  {
    name: 'Starter Gratis',
    price: 'Rp 0',
    desc: 'Cocok untuk konter baru yang ingin mulai mencatat transaksi harian.',
    features: ['1 Akun Owner', 'Maks. 100 Produk', 'Ringkasan Omzet & Laba 7 Hari'],
    cta: 'Mulai Gratis',
    href: '/register',
    highlight: false,
  },
  {
    name: 'Kios Pro',
    price: 'Rp 49.000',
    desc: 'Untuk konter aktif dengan banyak produk dan butuh laporan lengkap.',
    features: ['Hingga 3 Kasir', 'Produk Tanpa Batas', 'Ekspor Laporan & Kalender'],
    cta: 'Pilih Kios Pro',
    href: '/register',
    highlight: true,
  },
  {
    name: 'Juragan',
    price: 'Rp 99.000',
    desc: 'Solusi lengkap untuk pemilik konter dengan banyak cabang.',
    features: ['Kasir Tanpa Batas', 'Multi-Cabang Kios', 'Dukungan Prioritas'],
    cta: 'Pilih Juragan',
    href: '/register',
    highlight: false,
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <Link href="/" className="flex items-center gap-2">
            <img src="/assets/logo-left-tag.png" alt="Zuno Kios" className="h-9 w-auto" />
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:text-sm"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-brand-blue px-4 py-2 text-xs font-semibold text-white hover:bg-brand-blue-dark sm:text-sm"
            >
              Daftar Gratis
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
            Paket Langganan Simpel &amp; Terjangkau
          </h1>
          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            Mulai gratis tanpa kartu kredit. Upgrade kapan saja sesuai perkembangan kontermu.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-7 shadow-xs ${
                plan.highlight
                  ? 'border-brand-blue ring-2 ring-brand-blue/15'
                  : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
                  {plan.highlight && (
                    <span className="rounded-full bg-brand-yellow/25 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                      Paling Populer
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-slate-500">{plan.desc}</p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">{plan.price}</span>
                  <span className="text-xs text-slate-500">/bulan</span>
                </div>

                <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <span className="font-bold text-emerald-600">✓</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={plan.href}
                className={`mt-8 block w-full rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition ${
                  plan.highlight
                    ? 'bg-brand-blue text-white hover:bg-brand-blue-dark'
                    : 'border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
