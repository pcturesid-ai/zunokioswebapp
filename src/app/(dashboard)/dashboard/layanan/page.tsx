import { getLayananAndOperator } from '@/modules/layanan/queries';
import {
  addLayananAction,
  addOperatorAction,
  deleteLayananAction,
  deleteOperatorAction,
  seedLayananStandarAction,
} from '@/modules/layanan/actions';
import { getLayananIcon } from '@/modules/layanan/constants';

export default async function LayananPage() {
  const { layanan, operators } = await getLayananAndOperator();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Layanan &amp; Operator</h1>
          <p className="text-sm text-slate-500">
            Kelola kategori layanan konter dan daftar operator yang tersedia.
          </p>
        </div>

        <form action={seedLayananStandarAction}>
          <button
            type="submit"
            className="rounded-xl bg-brand-blue px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-blue-dark"
          >
            + Isi Layanan Standar (24)
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Layanan */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Daftar Layanan</h2>
          <form action={addLayananAction} className="mt-3 flex gap-2">
            <input
              type="text"
              name="nama"
              required
              maxLength={40}
              placeholder="Tambah layanan baru..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Tambah
            </button>
          </form>

          {layanan.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              Belum ada layanan. Klik &ldquo;Isi Layanan Standar (24)&rdquo; untuk mengisi
              otomatis.
            </p>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {layanan.map((l) => {
                const icon = getLayananIcon(l.nama);
                return (
                  <li
                    key={l.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {icon && (
                        <img
                          src={icon}
                          alt=""
                          className="h-5 w-5 shrink-0 object-contain"
                        />
                      )}
                      <span className="truncate text-xs font-semibold text-slate-800">
                        {l.nama}
                      </span>
                    </div>
                    <form action={deleteLayananAction.bind(null, l.id)}>
                      <button
                        type="submit"
                        className="ml-2 text-[11px] font-medium text-rose-600 hover:underline"
                      >
                        Hapus
                      </button>
                    </form>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Operator */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Daftar Operator</h2>
          <form action={addOperatorAction} className="mt-3 flex gap-2">
            <input
              type="text"
              name="nama"
              required
              maxLength={30}
              placeholder="Contoh: Telkomsel, XL, Indosat"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Tambah
            </button>
          </form>

          {operators.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">Belum ada operator tersimpan.</p>
          ) : (
            <ul className="mt-4 flex flex-wrap gap-2">
              {operators.map((op) => (
                <li
                  key={op.id}
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                >
                  <span>{op.nama}</span>
                  <form action={deleteOperatorAction.bind(null, op.id)}>
                    <button
                      type="submit"
                      className="text-rose-500 hover:text-rose-700"
                      aria-label={`Hapus ${op.nama}`}
                    >
                      ×
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
