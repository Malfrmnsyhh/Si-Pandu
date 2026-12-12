'use client';
// src/components/features/PortalHeader.tsx
// Header ringkas mobile-first untuk Portal Warga / Nasabah

import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { AlertTriangle, LogOut, Recycle, Tags } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Props {
  nama: string;
  kodeNasabah: string;
  emailVerified: boolean;
}

export default function PortalHeader({ nama, kodeNasabah, emailVerified }: Props) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-emerald-900/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
            <Recycle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold text-slate-900">
              Portal Warga Si Pandu
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {nama} • <span className="font-mono font-semibold">{kodeNasabah}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button asChild variant="ghost" size="sm" className="text-emerald-800 hover:bg-emerald-50">
            <Link href="/#katalog">
              <Tags className="h-4 w-4" />
              <span className="hidden sm:inline">Daftar Harga</span>
            </Link>
          </Button>
          {!emailVerified && (
            <Link href="/verifikasi" className="hidden sm:inline-flex">
              <Badge variant="warning" className="gap-1">
                <AlertTriangle className="h-3 w-3" />
                <span>Verifikasi Email</span>
              </Badge>
            </Link>
          )}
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
