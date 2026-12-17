'use client';
// src/components/features/PortalHeader.tsx
// Header ringkas mobile-first untuk Portal Warga / Nasabah

import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { LogOut, Tags } from 'lucide-react';
import { SiPanduLogo } from '@/components/brand/SiPanduLogo';
import { Button } from '@/components/ui/button';

interface Props {
  nama: string;
  kodeNasabah: string;
}

export default function PortalHeader({ nama, kodeNasabah }: Props) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-emerald-900/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tropical-teal-500"
            title="Ke Beranda Si Pandu"
          >
            <SiPanduLogo variant="full" size="sm" />
          </Link>
          <div className="hidden h-7 w-px bg-baltic-blue-900 sm:block" aria-hidden="true" />
          <div className="min-w-0">
            <div className="truncate text-xs font-bold text-baltic-blue-100 sm:text-sm">
              {nama}
            </div>
            <div className="truncate text-[11px] text-muted-foreground">
              Portal Warga • <span className="font-mono font-semibold text-baltic-blue-500">{kodeNasabah}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button asChild variant="ghost" size="sm" className="text-baltic-blue-300 hover:bg-tea-green-900 hover:text-baltic-blue-100">
            <Link href="/#daftar-harga">
              <Tags className="h-4 w-4" />
              <span className="hidden sm:inline">Daftar Harga</span>
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Keluar</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
