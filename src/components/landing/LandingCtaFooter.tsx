// src/components/landing/LandingCtaFooter.tsx
// Banner Gelap Final CTA (bg-baltic-blue-100 + glow tropical-teal-500) & Footer 4 Kolom Bersih

import Link from 'next/link';
import type { Role } from '@prisma/client';
import { ArrowRight } from 'lucide-react';
import { SiPanduLogo } from '@/components/brand/SiPanduLogo';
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
                Bergabung bersama warga PKK RW 05. Pendaftaran gratis, pembukuan atomik, dan saldo
                mudah dipantau langsung dari HP Anda.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              {isLoggedIn ? (
                <Button asChild variant="pillPrimary" size="pillLg">
                  <Link href={dashboardHref}>
                    <span>{role === 'NASABAH' ? 'Buka Portal Warga' : 'Buka Dashboard'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="pillPrimary" size="pillLg">
                    <Link href="/register">Daftar Warga</Link>
                  </Button>
                  <Button asChild variant="pillDark" size="pillLg">
                    <Link href="/login">Masuk Petugas / Admin</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 4-Column Footer */}
        <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Col 1: Brand */}
          <div className="space-y-3">
            <SiPanduLogo variant="full" size="md" />
            <p className="text-xs leading-relaxed text-baltic-blue-300">
              Simpanan Terpadu — Sistem Informasi Bank Sampah &amp; Tabungan Kas Warga PKK yang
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
                  Jadwal &amp; Lokasi PKK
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
                  Daftar &amp; Aktivasi Akun (OTP Email)
                </Link>
              </li>
              <li>
                <Link href="/lupa-password" className="hover:text-baltic-blue-100 hover:underline">
                  Lupa Password
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Kontak Sekretariat */}
          <div>
            <h3 className="text-sm font-bold text-baltic-blue-100">Kontak Sekretariat PKK</h3>
            <ul className="mt-3 space-y-2 text-xs font-medium text-baltic-blue-300">
              <li>Balai Warga RW 05, Surabaya</li>
              <li>Sabtu – Minggu, 08.00–11.30 WIB</li>
              <li>WhatsApp: +62 812-3456-7890</li>
              <li>Email: pkk.rw05@sipandu.id</li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-baltic-blue-900 pt-6 text-xs text-baltic-blue-500 sm:flex-row sm:items-center">
          <p>© 2026 Si Pandu v2.0 — Simpanan Terpadu Bank Sampah &amp; Kas Warga PKK.</p>
          <p>Standar BSI Surabaya • Pembukuan Atomik &amp; Transparan</p>
        </div>
      </div>
    </footer>
  );
}
