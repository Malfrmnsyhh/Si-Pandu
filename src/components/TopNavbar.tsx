'use client';
// src/components/TopNavbar.tsx
// Header responsif dengan Mobile Sheet Drawer, status verifikasi email, & menu akun

import { useState } from 'react';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import type { Role } from '@prisma/client';
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  LogOut,
  Menu,
  User as UserIcon,
} from 'lucide-react';
import Sidebar from './Sidebar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

interface TopNavbarProps {
  adminName: string;
  role: Role;
  tanggalHariIni: string;
  emailVerified: boolean;
}

export default function TopNavbar({
  adminName,
  role,
  tanggalHariIni,
  emailVerified,
}: TopNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-white/95 px-4 backdrop-blur lg:px-6">
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile Drawer Trigger */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="lg:hidden shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 border-0">
            <SheetTitle className="sr-only">Menu Navigasi Si Pandu</SheetTitle>
            <Sidebar role={role} nama={adminName} onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-slate-900 sm:text-base">
            Sistem Pengelolaan Bank Sampah PKK
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{tanggalHariIni}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {!emailVerified && (
          <Link href="/verifikasi" className="hidden sm:inline-flex">
            <Badge variant="warning" className="gap-1 hover:bg-amber-100">
              <AlertTriangle className="h-3 w-3" />
              <span>Verifikasi Email</span>
            </Badge>
          </Link>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" className="h-10 gap-2 px-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                {adminName.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden max-w-[140px] truncate text-xs font-bold text-slate-800 md:inline">
                {adminName}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="text-xs font-bold text-slate-900 normal-case">{adminName}</div>
              <div className="text-[11px] font-normal text-muted-foreground normal-case">
                Role: {role}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/profil" className="flex items-center gap-2">
                <UserIcon className="h-4 w-4 text-slate-500" />
                <span>Profil &amp; Keamanan</span>
              </Link>
            </DropdownMenuItem>
            {!emailVerified && (
              <DropdownMenuItem asChild>
                <Link href="/verifikasi" className="flex items-center gap-2 text-amber-700">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Verifikasi Email (OTP)</span>
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="text-rose-600 focus:bg-rose-50 focus:text-rose-700 font-semibold"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar (Logout)</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
