import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Zuno Kios',
  description: 'Aplikasi pembukuan dan manajemen konter pulsa Zuno Kios.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/assets/logo-center.png',
    apple: '/assets/icon-192.png',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
