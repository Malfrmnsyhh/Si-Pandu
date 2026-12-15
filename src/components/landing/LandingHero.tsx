'use client';
// src/components/landing/LandingHero.tsx
// Hero Light Mode (white -> tea-green-900) dengan animasi entrance, pop-in, & floating organik

import Link from 'next/link';
import type { Role } from '@prisma/client';
import { ArrowRight } from 'lucide-react';
import { formatAngka, formatRupiah } from '@/lib/utils';
import {
  FloatingElement,
  PopIn,
  StaggerContainer,
  StaggerItem,
  TapScale,
} from '@/components/motion/MotionPrimitives';
import { Button } from '@/components/ui/button';

export interface LatestSetoranPreview {
  kodeNota: string;
  totalRupiah: number;
}

export interface LandingHeroProps {
  isLoggedIn: boolean;
  role: Role | null;
  dashboardHref: string;
  katalogCount: number;
  totalWarga: number;
  totalKg: number;
  totalUnit: number;
  totalSaldoWarga: number;
  latestSetoran: LatestSetoranPreview | null;
}

const VALUE_PILLS_ROW_1 = [
  'Standar BSI Surabaya',
  '1 Nota Multi-Item',
  'Pisah Kg & Buah',
] as const;

const VALUE_PILLS_ROW_2 = [
  'Cair Tunai Tanpa Potongan',
  'Struk Resmi',
  'Portal Warga',
] as const;

export default function LandingHero({
  isLoggedIn,
  role,
  dashboardHref,
  katalogCount,
  totalWarga,
  totalKg,
  totalUnit,
  totalSaldoWarga,
  latestSetoran,
}: LandingHeroProps) {
  const displaySaldo = totalSaldoWarga > 0 ? formatRupiah(totalSaldoWarga) : formatRupiah(185500);
  const displaySaldoLabel =
    totalSaldoWarga > 0 ? 'Total Tabungan Warga Aktif' : 'Saldo Tabungan Aktif';
  const displayMemberLine =
    totalWarga > 0 ? `${totalWarga} Warga Terdaftar • Aktif` : 'W-001 • Ibu Siti Aminah';

  const displayNotif = latestSetoran
    ? `+ ${formatRupiah(latestSetoran.totalRupiah)} • Setoran #${latestSetoran.kodeNota}`
    : '+ Rp 24.000 • Setoran #STR-20261212';

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white to-tea-green-900 py-10 sm:py-16 lg:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Column — Above-the-fold Staggered Entrance */}
        <StaggerContainer immediate staggerChildren={0.08} className="space-y-6 lg:col-span-6">
          {/* Mobile Eyebrow Pill */}
          <StaggerItem distance={14} className="md:hidden">
            <div className="inline-flex items-center rounded-full border border-light-green-700 bg-tea-green-800 px-3.5 py-1 text-[11px] font-bold tracking-wide text-light-green-100">
              BANK SAMPAH &amp; KAS WARGA • STANDAR BSI
            </div>
          </StaggerItem>

          {/* Dual-tone Headline */}
          <StaggerItem distance={20}>
            <h1 className="text-3xl font-extrabold leading-[1.14] tracking-tight text-baltic-blue-100 sm:text-5xl lg:text-[52px]">
              <span className="block">Ubah Sampah Terpilah</span>
              <span className="block">
                Menjadi <span className="text-tropical-teal-500">Tabungan</span>
              </span>
              <span className="block">
                <span className="text-brand-emerald-500">Berharga</span> untuk Warga
              </span>
            </h1>
          </StaggerItem>

          <StaggerItem distance={18}>
            <p className="max-w-xl text-sm leading-relaxed text-baltic-blue-300 sm:text-base">
              Catat penimbangan sampah secara transparan, pantau saldo tabungan real-time, dan cek{' '}
              <strong className="font-bold text-baltic-blue-100">
                {katalogCount} harga standar BSI
              </strong>{' '}
              langsung dari ponsel Anda.
            </p>
          </StaggerItem>

          {/* CTA Row */}
          <StaggerItem distance={16}>
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:gap-5">
              {isLoggedIn ? (
                <TapScale className="w-full sm:w-auto">
                  <Button asChild variant="pillPrimary" size="pillLg" className="w-full sm:w-auto">
                    <Link href={dashboardHref}>
                      <span>
                        {role === 'NASABAH'
                          ? 'Lihat Saldo di Portal Warga'
                          : 'Masuk ke Dashboard Pengurus'}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </TapScale>
              ) : (
                <TapScale className="w-full sm:w-auto">
                  <Button asChild variant="pillPrimary" size="pillLg" className="w-full sm:w-auto">
                    <Link href="/register">Daftar Akun Warga Gratis</Link>
                  </Button>
                </TapScale>
              )}

              {/* Desktop secondary icon+label link */}
              <a
                href="#daftar-harga"
                className="group hidden items-center gap-3 rounded-full text-sm font-bold text-baltic-blue-100 transition-colors hover:text-baltic-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tropical-teal-500 sm:inline-flex"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-baltic-blue-100 text-light-green-500 transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Lihat Daftar Harga</span>
              </a>

              {/* Mobile secondary outline pill */}
              <TapScale className="w-full sm:hidden">
                <Button asChild variant="pillOutline" size="pill" className="w-full">
                  <a href="#daftar-harga">Lihat Daftar Harga ({katalogCount} Jenis) →</a>
                </Button>
              </TapScale>
            </div>
          </StaggerItem>

          {/* Divider + 2 Rows of Value Pills */}
          <StaggerItem distance={14} className="hidden border-t border-baltic-blue-900 pt-5 sm:block">
            <div className="flex flex-wrap gap-2">
              {VALUE_PILLS_ROW_1.map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center rounded-full border border-baltic-blue-900 bg-white px-3.5 py-1.5 text-xs font-medium text-baltic-blue-300 shadow-sm"
                >
                  {pill}
                </span>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {VALUE_PILLS_ROW_2.map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center rounded-full border border-baltic-blue-900 bg-white px-3.5 py-1.5 text-xs font-medium text-baltic-blue-300 shadow-sm"
                >
                  {pill}
                </span>
              ))}
            </div>
          </StaggerItem>
        </StaggerContainer>

        {/* Right Column — Floating Fintech Composition */}
        <div className="relative lg:col-span-6">
          {/* Desktop Composition (sm+) */}
          <div className="relative mx-auto hidden min-h-[480px] max-w-[600px] sm:block lg:min-h-[520px]">
            {/* Concentric Glass Rings (centered wrapper keeps transform isolated from PopIn scale) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <PopIn immediate initialScale={0.9} delay={0.05} className="relative flex items-center justify-center">
                <div className="h-[460px] w-[460px] rounded-full border border-baltic-blue-900/70 bg-white/30" />
                <div className="absolute h-[350px] w-[350px] rounded-full border border-baltic-blue-900/60 bg-tea-green-900/40" />
                <div className="absolute h-[230px] w-[230px] rounded-full border border-tropical-teal-900/80 bg-white/40" />
              </PopIn>
            </div>

            {/* Floating Widget: Statistik Setoran (delay 0.35 + hover lift) */}
            <div className="absolute left-0 top-3 z-20 w-60">
              <PopIn immediate delay={0.35} hoverLift>
                <div className="rounded-2xl border border-baltic-blue-900/90 bg-white p-4 shadow-lg transition-shadow hover:shadow-xl">
                  <div className="text-[11px] font-semibold text-baltic-blue-300">
                    Statistik Bank Sampah Live
                  </div>
                  <div className="mt-2.5 flex items-end justify-between gap-3">
                    <div>
                      <div className="text-lg font-extrabold leading-tight text-baltic-blue-100">
                        {formatAngka(totalKg, 1)} Kg
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-tropical-teal-500">
                        {totalWarga} Warga
                        {totalUnit > 0 ? ` • ${formatAngka(totalUnit, 0)} Buah` : ''}
                      </div>
                    </div>
                    <div className="flex items-end gap-1.5" aria-hidden="true">
                      <span className="h-5 w-2 rounded-sm bg-baltic-blue-900" />
                      <span className="h-8 w-2 rounded-sm bg-tropical-teal-700" />
                      <span className="h-6 w-2 rounded-sm bg-tropical-teal-500" />
                      <span className="h-10 w-2 rounded-sm bg-brand-emerald-500" />
                      <span className="h-11 w-2 rounded-sm bg-baltic-blue-500" />
                    </div>
                  </div>
                </div>
              </PopIn>
            </div>

            {/* Floating Card: Katalog 57 Jenis (PopIn 0.25 + FloatingElement 6.5s) */}
            <div className="absolute right-0 top-10 z-10 w-[300px]">
              <PopIn immediate delay={0.25}>
                <FloatingElement amplitude={7} duration={6.5} delay={0.4}>
                  <div className="rounded-3xl bg-gradient-to-br from-brand-emerald-500 to-light-green-500 p-5 shadow-xl">
                    <span className="inline-flex rounded-full bg-light-green-800 px-3 py-1 text-[10px] font-extrabold tracking-wider text-light-green-100">
                      KATALOG STANDAR BSI
                    </span>
                    <h2 className="mt-3 text-2xl font-extrabold leading-snug text-baltic-blue-100">
                      {katalogCount} Jenis Sampah Diterima
                    </h2>
                    <p className="mt-2 text-xs font-semibold text-light-green-100">
                      Kertas • PET/PP • Logam • Jelantah
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-brand-emerald-100">
                      Harga transparan • Satuan kg &amp; buah terpisah
                    </p>
                  </div>
                </FloatingElement>
              </PopIn>
            </div>

            {/* Focal Card: Kartu Nasabah Si Pandu (PopIn 0.15 + FloatingElement 5.5s) */}
            <div className="absolute bottom-14 left-4 z-30 w-[355px]">
              <PopIn immediate delay={0.15}>
                <FloatingElement amplitude={8} duration={5.5}>
                  <div className="rounded-3xl bg-gradient-to-br from-baltic-blue-500 to-tropical-teal-500 p-6 text-white shadow-2xl">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold tracking-wider text-brand-emerald-900">
                        KARTU NASABAH SI PANDU
                      </span>
                      <span className="rounded-full bg-light-green-500 px-2.5 py-0.5 text-[11px] font-extrabold text-baltic-blue-100">
                        Aktif
                      </span>
                    </div>

                    <div className="mt-6">
                      <div className="text-xs font-medium text-baltic-blue-900">
                        {displaySaldoLabel}
                      </div>
                      <div className="mt-1 text-3xl font-extrabold tracking-tight text-white">
                        {displaySaldo}
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-3 text-xs">
                      <span className="font-semibold text-white">{displayMemberLine}</span>
                      <span className="font-medium text-brand-emerald-900">RT 02 / RW 03</span>
                    </div>
                  </div>
                </FloatingElement>
              </PopIn>
            </div>

            {/* Floating Notification Badge (delay 0.45 + hover lift) */}
            <div className="absolute bottom-2 right-2 z-40">
              <PopIn immediate delay={0.45} hoverLift>
                <div className="inline-flex items-center gap-2.5 rounded-full border border-baltic-blue-900 bg-white px-4 py-2.5 text-xs font-bold text-baltic-blue-100 shadow-lg transition-shadow hover:shadow-xl">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand-emerald-500"
                    aria-hidden="true"
                  />
                  <span className="max-w-[260px] truncate">{displayNotif}</span>
                </div>
              </PopIn>
            </div>
          </div>

          {/* Mobile Compact Composition (390px parity — immediate mount, zero stuck elements) */}
          <div className="space-y-4 sm:hidden">
            <PopIn immediate delay={0.15}>
              <div className="rounded-3xl bg-gradient-to-br from-baltic-blue-500 to-tropical-teal-500 p-5 text-white shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wider text-brand-emerald-900">
                    KARTU NASABAH SI PANDU
                  </span>
                  <span className="rounded-full bg-light-green-500 px-2.5 py-0.5 text-[11px] font-extrabold text-baltic-blue-100">
                    Aktif
                  </span>
                </div>

                <div className="mt-4">
                  <div className="text-xs text-baltic-blue-900">{displaySaldoLabel}</div>
                  <div className="mt-0.5 text-3xl font-extrabold tracking-tight text-white">
                    {displaySaldo}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-xs">
                  <span className="truncate font-semibold text-white">{displayMemberLine}</span>
                  <span className="shrink-0 text-brand-emerald-900">
                    {formatAngka(totalKg, 1)} Kg
                  </span>
                </div>
              </div>
            </PopIn>

            <StaggerContainer immediate delayChildren={0.2} staggerChildren={0.07} className="flex flex-wrap gap-2">
              {['1 Nota Multi-Item', 'Pisah Kg & Buah', 'Cair Tunai Tanpa Potongan'].map((pill) => (
                <StaggerItem key={pill} distance={10}>
                  <span className="inline-flex items-center rounded-full border border-baltic-blue-900 bg-white px-3 py-1 text-xs font-medium text-baltic-blue-300">
                    {pill}
                  </span>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
