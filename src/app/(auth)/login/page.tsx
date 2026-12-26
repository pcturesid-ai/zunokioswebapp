import Link from 'next/link';
import { LoginForm } from '@/components/auth/LoginForm';

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link href="/">
            <img
              src="/assets/logo-left-tag.png"
              alt="Zuno Kios"
              className="mb-4 h-12 w-auto"
            />
          </Link>
          <h1 className="text-xl font-bold text-slate-900">Masuk ke Zuno Kios</h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola transaksi dan pembukuan konter harianmu.
          </p>
        </div>

        <LoginForm />
      </div>
    </main>
  );
}
