// src/app/layout.tsx
// Root layout — Plus Jakarta Sans via next/font, SessionProvider, & Sonner Toaster

import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { Toaster } from 'sonner';
import SessionProviderWrapper from '@/components/SessionProviderWrapper';
import '@/styles/globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Si Pandu — Sistem Informasi Bank Sampah',
  description:
    'Sistem Informasi Pengelolaan Bank Sampah, Buku Tabungan Warga, dan Pembukuan Kas',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${plusJakarta.variable} scroll-smooth motion-reduce:scroll-auto`}>
      <body className="min-h-screen bg-background font-sans text-foreground">
        <SessionProviderWrapper>
          {children}
          <Toaster richColors position="top-right" closeButton />
        </SessionProviderWrapper>
      </body>
    </html>
  );
}
