// src/components/landing/LandingHero.tsx
// Hero Light Mode (white -> tea-green-900) split 12-kolom dengan kartu melayang & data live DB

import Link from 'next/link';
import type { Role } from '@prisma/client';
import { ArrowRight } from 'lucide-react';
import { formatAngka, formatRupiah } from '@/lib/utils';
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
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-6">
          {/* Mobile Eyebrow Pill */}
          <div className="inline-flex items-center rounded-full border border-light-green-700 bg-tea-green-800 px-3.5 py-1 text-[11px] font-bold tracking-wide text-light-green-100 md:hidden">
            BANK SAMPAH &amp; KAS PKK • STANDAR BSI
          </div>

          {/* Dual-tone Headline matching FigCraft Desktop & Mobile */}
          <h1 className="text-3xl font-extrabold leading-[1.14] tracking-tight text-baltic-blue-100 sm:text-5xl lg:text-[52px]">
            <span className="block">Ubah Sampah Terpilah</span>
            <span className="block">
              Menjadi <span className="text-tropical-teal-500">Tabungan</span>
            </span>
            <span className="block">
              <span className="text-brand-emerald-500">Berharga</span> untuk Warga
            </span>
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-baltic-blue-300 sm:text-base">
            Catat penimbangan sampah secara transparan, pantau saldo tabungan real-time, dan cek{' '}
            <strong className="font-bold text-baltic-blue-100">{katalogCount} harga standar BSI</strong>{' '}
            langsung dari ponsel Anda.
          </p>

          {/* CTA Row (Adaptive Guest vs Logged-in) */}
          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:gap-5">
            {isLoggedIn ? (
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
            ) : (
              <Button asChild variant="pillPrimary" size="pillLg" className="w-full sm:w-auto">
                <Link href="/register">Daftar Akun Warga Gratis</Link>
              </Button>
            )}

            {/* Desktop secondary icon+label link */}
            <a
              href="#daftar-harga"
              className="group hidden items-center gap-3 text-sm font-bold text-baltic-blue-100 transition-colors hover:text-baltic-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tropical-teal-500 rounded-full sm:inline-flex"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-baltic-blue-100 text-light-green-500 transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Lihat Daftar Harga</span>
            </a>

            {/* Mobile secondary full-width outline pill */}
            <Button asChild variant="pillOutline" size="pill" className="w-full sm:hidden">
              <a href="#daftar-harga">Lihat Daftar Harga ({katalogCount} Jenis) →</a>
            </Button>
          </div>

          {/* Subtle Divider + 2 Rows of Value Pills */}
          <div className="hidden border-t border-baltic-blue-900 pt-5 sm:block">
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
          </div>
        </div>

        {/* Right Column — Floating Cards & Concentric Glass Rings */}
        <div className="relative lg:col-span-6">
          {/* Desktop Composition (lg & sm+) */}
          <div className="relative mx-auto hidden min-h-[480px] max-w-[600px] sm:block lg:min-h-[520px]">
            {/* Concentric Glass Rings */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-baltic-blue-900/70 bg-white/30"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[350px] w-[350px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-baltic-blue-900/60 bg-tea-green-900/40"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-tropical-teal-900/80 bg-white/40"
            />

            {/* Floating Widget: Statistik Setoran (Live DB Props) */}
            <div className="absolute left-0 top-3 z-20 w-60 rounded-2xl border border-baltic-blue-900/90 bg-white p-4 shadow-lg">
              <div className="text-[11px] font-semibold text-baltic-blue-300">
                Statistik Bank Sampah Live
              </div>
              <div className="mt-2.5 flex items-end justify-between gap-3">
                <div>
                  <div className="text-lg font-extrabold leading-tight text-baltic-blue-100">
                    {formatAngka(totalKg, 1)} Kg
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-tropical-teal-500">
                    {totalWarga} Warga{totalUnit > 0 ? ` • ${formatAngka(totalUnit, 0)} Buah` : ''}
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

            {/* Floating Card: Katalog 57 Jenis (emerald-500 -> light-green-500) */}
            <div className="absolute right-0 top-10 z-10 w-[300px] rounded-3xl bg-gradient-to-br from-brand-emerald-500 to-light-green-500 p-5 shadow-xl">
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

            {/* Focal Card: Kartu Nasabah Si Pandu (baltic-blue-500 -> tropical-teal-500) */}
            <div className="absolute bottom-14 left-4 z-30 w-[355px] rounded-3xl bg-gradient-to-br from-baltic-blue-500 to-tropical-teal-500 p-6 text-white shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-wider text-brand-emerald-900">
                  KARTU NASABAH SI PANDU
                </span>
                <span className="rounded-full bg-light-green-500 px-2.5 py-0.5 text-[11px] font-extrabold text-baltic-blue-100">
                  Aktif
                </span>
              </div>

              <div className="mt-6">
                <div className="text-xs font-medium text-baltic-blue-900">{displaySaldoLabel}</div>
                <div className="mt-1 text-3xl font-extrabold tracking-tight text-white">
                  {displaySaldo}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-3 text-xs">
                <span className="font-semibold text-white">{displayMemberLine}</span>
                <span className="font-medium text-brand-emerald-900">RT 02 / RW 05</span>
              </div>
            </div>

            {/* Floating Notification Badge */}
            <div className="absolute bottom-2 right-2 z-40 inline-flex items-center gap-2.5 rounded-full border border-baltic-blue-900 bg-white px-4 py-2.5 text-xs font-bold text-baltic-blue-100 shadow-lg">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand-emerald-500" aria-hidden="true" />
              <span className="truncate max-w-[260px]">{displayNotif}</span>
            </div>
          </div>

          {/* Mobile Compact Composition (390px parity — zero overflow) */}
          <div className="space-y-4 sm:hidden">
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
                <span className="shrink-0 text-brand-emerald-900">{formatAngka(totalKg, 1)} Kg</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {['1 Nota Multi-Item', 'Pisah Kg & Buah', 'Cair Tunai Tanpa Potongan'].map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center rounded-full border border-baltic-blue-900 bg-white px-3 py-1 text-xs font-medium text-baltic-blue-300"
                >
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
