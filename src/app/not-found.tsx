// src/app/not-found.tsx
// Halaman 404 kustom selaras dengan Design System Si Pandu v2.0

import Link from 'next/link';
import { ArrowLeft, Compass, LogIn } from 'lucide-react';
import { SiPanduLogo } from '@/components/brand/SiPanduLogo';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-white to-tea-green-900 px-4 py-12 text-center">
      <div className="w-full max-w-md rounded-3xl border border-baltic-blue-900 bg-white p-8 shadow-xl">
        <div className="flex justify-center">
          <SiPanduLogo variant="full" size="md" />
        </div>

        <div className="mx-auto mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-tea-green-800 text-tropical-teal-300">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>

        <p className="mt-4 font-mono text-xs font-extrabold uppercase tracking-widest text-tropical-teal-500">
          Error 404
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-baltic-blue-100">
          Halaman Tidak Ditemukan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-baltic-blue-300">
          Maaf, halaman yang Anda cari tidak tersedia atau alamatnya sudah berubah.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button asChild variant="pillPrimary" size="pill">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>
          </Button>
          <Button asChild variant="pillOutline" size="pill">
            <Link href="/login">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Masuk Akun</span>
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
