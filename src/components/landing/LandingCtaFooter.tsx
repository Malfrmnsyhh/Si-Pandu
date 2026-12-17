'use client';
// src/components/landing/LandingCtaFooter.tsx
// Banner Gelap Final CTA (PopIn scale 0.97 -> 1) & Footer 4 Kolom (FadeIn)

import Link from 'next/link';
import type { Role } from '@prisma/client';
import { ArrowRight } from 'lucide-react';
import { SiPanduLogo } from '@/components/brand/SiPanduLogo';
import { buildAdminWaHref, formatNoHpDisplay, getAdminWaNumber } from '@/lib/utils';
import { FadeIn, PopIn, TapScale } from '@/components/motion/MotionPrimitives';
import { Button } from '@/components/ui/button';

export interface LandingCtaFooterProps {
  isLoggedIn: boolean;
  role: Role | null;
  dashboardHref: string;
}

export default function LandingCtaFooter({
  isLoggedIn,
  role,
  dashboardHref,
}: LandingCtaFooterProps) {
  return (
    <footer className="bg-white pt-16 pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Final CTA Dark Banner */}
        <PopIn initialScale={0.97}>
          <div className="relative overflow-hidden rounded-3xl bg-baltic-blue-100 px-6 py-10 text-white shadow-xl sm:px-12 sm:py-14">
            {/* Glow Accents */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-tropical-teal-500/25 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 left-1/3 h-52 w-52 rounded-full bg-brand-emerald-500/20 blur-3xl"
            />

            <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-xl space-y-3">
                <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                  Siap Ubah Sampah Rumah Tangga Jadi Tabungan?
                </h2>
                <p className="text-sm leading-relaxed text-baltic-blue-900 sm:text-base">
                  Bergabung bersama warga RT 02 RW 03. Pendaftaran gratis, pembukuan atomik, dan saldo
                  mudah dipantau langsung dari HP Anda.
                </p>
              </div>

              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                {isLoggedIn ? (
                  <TapScale className="w-full sm:w-auto">
                    <Button asChild variant="pillPrimary" size="pillLg" className="w-full sm:w-auto">
                      <Link href={dashboardHref}>
                        <span>{role === 'NASABAH' ? 'Buka Portal Warga' : 'Buka Dashboard'}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </TapScale>
                ) : (
                  <>
                    <TapScale className="w-full sm:w-auto">
                      <Button asChild variant="pillPrimary" size="pillLg" className="w-full sm:w-auto">
                        <Link href="/register">Daftar Warga</Link>
                      </Button>
                    </TapScale>
                    <TapScale className="w-full sm:w-auto">
                      <Button asChild variant="pillDark" size="pillLg" className="w-full sm:w-auto">
                        <Link href="/login">Masuk Petugas / Admin</Link>
                      </Button>
                    </TapScale>
                  </>
                )}
              </div>
            </div>
          </div>
        </PopIn>

        {/* 4-Column Footer */}
        <FadeIn direction="up" distance={14} delay={0.06}>
          <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {/* Col 1: Brand */}
            <div className="space-y-3">
              <SiPanduLogo variant="full" size="md" />
              <p className="text-xs leading-relaxed text-baltic-blue-300">
                Simpanan Terpadu — Sistem Informasi Bank Sampah &amp; Tabungan Kas Warga yang
                transparan, atomik, dan ramah warga.
              </p>
            </div>

            {/* Col 2: Navigasi */}
            <div>
              <h3 className="text-sm font-bold text-baltic-blue-100">Navigasi</h3>
              <ul className="mt-3 space-y-2 text-xs font-medium text-baltic-blue-300">
                <li>
                  <a href="#tata-cara" className="hover:text-baltic-blue-100 hover:underline">
                    Tata Cara Menabung
                  </a>
                </li>
                <li>
                  <a href="#fitur" className="hover:text-baltic-blue-100 hover:underline">
                    Fitur Utama
                  </a>
                </li>
                <li>
                  <a href="#daftar-harga" className="hover:text-baltic-blue-100 hover:underline">
                    Daftar Harga BSI
                  </a>
                </li>
                <li>
                  <a href="#jadwal" className="hover:text-baltic-blue-100 hover:underline">
                    Jadwal &amp; Lokasi Pos
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 3: Akses Portal */}
            <div>
              <h3 className="text-sm font-bold text-baltic-blue-100">Akses Portal</h3>
              <ul className="mt-3 space-y-2 text-xs font-medium text-baltic-blue-300">
                <li>
                  <Link href="/portal" className="hover:text-baltic-blue-100 hover:underline">
                    Portal Warga (/portal)
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-baltic-blue-100 hover:underline">
                    Dashboard Petugas &amp; Admin
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-baltic-blue-100 hover:underline">
                    Daftar Akun Warga
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-baltic-blue-100 hover:underline">
                    Masuk ke Akun
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 4: Kontak Sekretariat */}
            <div>
              <h3 className="text-sm font-bold text-baltic-blue-100">Kontak Sekretariat</h3>
              <ul className="mt-3 space-y-2 text-xs font-medium text-baltic-blue-300">
                <li>Bank Sampah Rukun Jaya RT 02 RW 03 Jambangan</li>
                <li>Setiap Rabu, 08.00–11.30 WIB</li>
                <li>
                  WhatsApp:{' '}
                  <a
                    href={buildAdminWaHref('Halo Pengurus Bank Sampah Si Pandu')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-baltic-blue-200 hover:text-baltic-blue-100 hover:underline"
                  >
                    {formatNoHpDisplay(getAdminWaNumber())}
                  </a>
                </li>
                <li>Email: kontak@sipandu.id</li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright Bar */}
          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-baltic-blue-900 pt-6 text-xs text-baltic-blue-500 sm:flex-row sm:items-center">
            <p>© 2026 Si Pandu v2.0 — Simpanan Terpadu Bank Sampah &amp; Kas Warga.</p>
            <p>Standar BSI Surabaya • Pembukuan Atomik &amp; Transparan</p>
          </div>
        </FadeIn>
      </div>
    </footer>
  );
}
