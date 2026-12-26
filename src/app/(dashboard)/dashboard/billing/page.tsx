const PLANS = [
  {
    code: 'free',
    name: 'Starter Gratis',
    price: 'Rp 0',
    period: '/bulan',
    features: ['1 Kasir / Owner', 'Maks. 100 Produk', 'Laporan Harian 7 Hari'],
    current: true,
  },
  {
    code: 'pro',
    name: 'Kios Pro',
    price: 'Rp 49.000',
    period: '/bulan',
    features: ['3 Kasir', 'Produk Tanpa Batas', 'Ekspor Laporan & Kalender'],
    highlight: true,
  },
  {
    code: 'juragan',
    name: 'Juragan',
    price: 'Rp 99.000',
    period: '/bulan',
    features: ['Kasir Tanpa Batas', 'Multi-Cabang Kios', 'Prioritas Dukungan'],
  },
];

export default function BillingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Langganan &amp; Tagihan</h1>
        <p className="text-sm text-slate-500">
          Pilih paket bulanan sesuai kebutuhan konter kamu.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.code}
            className={`flex flex-col justify-between rounded-2xl border p-6 shadow-xs ${
              plan.highlight
                ? 'border-brand-blue bg-white ring-2 ring-brand-blue/15'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">{plan.name}</h2>
                {plan.current && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Aktif
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-slate-900">
                  {plan.price}
                </span>
                <span className="text-xs text-slate-500">{plan.period}</span>
              </div>

              <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <span className="text-emerald-600">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              disabled={plan.current}
              className={`mt-6 w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                plan.current
                  ? 'cursor-default bg-slate-100 text-slate-500'
                  : 'bg-brand-blue text-white hover:bg-brand-blue-dark'
              }`}
            >
              {plan.current ? 'Paket Saat Ini' : 'Segera Hadir (Tahap 3)'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
