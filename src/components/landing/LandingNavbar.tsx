'use client';
// src/components/landing/LandingNavbar.tsx
// Sticky light header dengan backdrop blur, entrance halus, & micro-interaction CTA

import { useState } from 'react';
import Link from 'next/link';
import type { Role } from '@prisma/client';
import { ArrowRight, Menu } from 'lucide-react';
import { SiPanduLogo } from '@/components/brand/SiPanduLogo';
import { FadeIn, TapScale } from '@/components/motion/MotionPrimitives';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

export interface LandingNavbarProps {
  isLoggedIn: boolean;
  role: Role | null;
  dashboardHref: string;
}

const NAV_LINKS = [
  { href: '#tata-cara', label: 'Tata Cara' },
  { href: '#fitur', label: 'Fitur Utama' },
  { href: '#daftar-harga', label: 'Daftar Harga' },
  { href: '#jadwal', label: 'Jadwal & Lokasi' },
] as const;

export default function LandingNavbar({
  isLoggedIn,
  role,
  dashboardHref,
}: LandingNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-baltic-blue-900/70 bg-white/90 backdrop-blur-md">
      <FadeIn direction="down" distance={12} duration={0.4} immediate>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-8">
          {/* Brand */}
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tropical-teal-500"
          >
            <SiPanduLogo variant="full" size="md" />
          </Link>

          {/* Desktop Anchor Links */}
          <nav
            aria-label="Navigasi beranda"
            className="hidden items-center gap-8 text-sm font-semibold text-baltic-blue-300 md:flex"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded transition-colors hover:text-baltic-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tropical-teal-500"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-4 md:flex">
            {isLoggedIn ? (
              <TapScale>
                <Button asChild variant="pillPrimary" size="pill">
                  <Link href={dashboardHref}>
                    <span>{role === 'NASABAH' ? 'Buka Portal Warga' : 'Buka Dashboard'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </TapScale>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded px-2 py-1.5 text-sm font-semibold text-baltic-blue-100 transition-colors hover:text-baltic-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tropical-teal-500"
                >
                  Masuk
                </Link>
                <TapScale>
                  <Button asChild variant="pillOutline" size="pill">
                    <Link href="/register">Daftar Warga</Link>
                  </Button>
                </TapScale>
              </>
            )}
          </div>

          {/* Mobile Actions (390px parity) */}
          <div className="flex items-center gap-2 md:hidden">
            {isLoggedIn ? (
              <TapScale>
                <Button asChild variant="pillPrimary" size="sm" className="rounded-full px-3.5">
                  <Link href={dashboardHref}>{role === 'NASABAH' ? 'Portal' : 'Dashboard'}</Link>
                </Button>
              </TapScale>
            ) : (
              <TapScale>
                <Button asChild variant="pillOutline" size="sm" className="rounded-full px-3.5">
                  <Link href="/login">Masuk</Link>
                </Button>
              </TapScale>
            )}

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 rounded-lg border-baltic-blue-900 text-baltic-blue-100"
                  aria-label="Buka menu navigasi"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="border-l border-baltic-blue-900 bg-white p-0 text-baltic-blue-100 [&>button]:text-baltic-blue-300 [&>button]:hover:bg-tea-green-900 [&>button]:hover:text-baltic-blue-100"
              >
                <SheetTitle className="sr-only">Menu Navigasi Si Pandu</SheetTitle>
                <div className="flex h-full flex-col justify-between p-6">
                  <div className="space-y-6">
                    <SiPanduLogo variant="full" size="md" showSubtitle />

                    <nav aria-label="Menu mobile" className="flex flex-col space-y-1">
                      {NAV_LINKS.map((item) => (
                        <a
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="rounded-xl px-3 py-2.5 text-sm font-semibold text-baltic-blue-300 transition-colors hover:bg-tea-green-900 hover:text-baltic-blue-100"
                        >
                          {item.label}
                        </a>
                      ))}
                    </nav>
                  </div>

                  <div className="space-y-2.5 border-t border-baltic-blue-900 pt-5">
                    {isLoggedIn ? (
                      <Button asChild variant="pillPrimary" size="pill" className="w-full">
                        <Link href={dashboardHref} onClick={() => setMobileMenuOpen(false)}>
                          <span>{role === 'NASABAH' ? 'Buka Portal Warga' : 'Buka Dashboard'}</span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    ) : (
                      <>
                        <Button asChild variant="pillPrimary" size="pill" className="w-full">
                          <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                            Daftar Akun Warga Gratis
                          </Link>
                        </Button>
                        <Button asChild variant="pillOutline" size="pill" className="w-full">
                          <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                            Masuk ke Akun
                          </Link>
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </FadeIn>
    </header>
  );
}
