import Link from 'next/link';
import { RegisterForm } from '@/components/auth/RegisterForm';

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F3F6FA] px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-lg shadow-slate-200/70">
        <div className="bg-gradient-to-br from-[#0059AD] to-[#004182] px-6 py-6 text-center text-white">
          <Link href="/" className="inline-block rounded-2xl bg-white px-4 py-2 shadow-sm">
            <img src="/assets/logo-left-tag.png" alt="Zuno Kios" className="h-9 w-auto" />
          </Link>
          <h1 className="mt-4 text-xl font-extrabold">Daftar Kios Baru</h1>
          <p className="mt-1 text-xs text-blue-100">
            Mulai uji coba gratis 14 hari tanpa kartu kredit.
          </p>
        </div>

        <div className="p-6 sm:p-7">
          <RegisterForm />
        </div>
      </div>
    </main>
  );
}
