import Link from 'next/link';

export default function MarketingHomePage() {
  return (
    <main>
      <h1>Zuno Kios SaaS</h1>
      <p>Struktur proyek siap dikembangkan. Tampilan dan fitur akan dibangun bertahap.</p>
      <nav>
        <Link href="/pricing">Harga Paket</Link> · <Link href="/login">Masuk</Link> ·{' '}
        <Link href="/dashboard">Dashboard</Link>
      </nav>
    </main>
  );
}
