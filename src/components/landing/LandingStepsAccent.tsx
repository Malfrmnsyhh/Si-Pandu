// src/components/landing/LandingStepsAccent.tsx
// Blok penuh aksen light-green-500 -> tea-green-500 dengan watermark "SIPANDU",
// Dark Preview Card Portal Saldo Warga (kiri), & 3 Langkah Mudah (kanan)

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { formatAngka, formatRupiah } from '@/lib/utils';

export interface LandingStepsAccentProps {
  isLoggedIn: boolean;
  dashboardHref: string;
  totalKg: number;
  totalUnit: number;
}

const STEPS = [
  {
    num: '01',
    title: 'Daftar & Pilah Sampah',
    desc: 'Buat akun warga atau daftar lewat petugas PKK, lalu pilah sampah bersih sesuai kategori.',
  },
  {
    num: '02',
    title: 'Timbang & Terima 1 Nota',
    desc: 'Bawa ke pos penimbangan PKK; petugas mencatat semua item dan mencetak struk resmi.',
  },
  {
    num: '03',
    title: 'Pantau Saldo & Cairkan Tunai',
    desc: 'Cek akumulasi tabungan kapan saja di Portal Warga dan cairkan tunai saat dibutuhkan.',
  },
] as const;

export default function LandingStepsAccent({
  isLoggedIn,
  dashboardHref,
  totalKg,
  totalUnit,
}: LandingStepsAccentProps) {
  const previewKg = totalKg > 0 ? formatAngka(totalKg, 1) : '18,4';
  const previewUnit = totalUnit > 0 ? formatAngka(totalUnit, 0) : '24';

  return (
    <section
      id="tata-cara"
      className="relative overflow-hidden bg-gradient-to-r from-light-green-500 to-tea-green-500 py-16 sm:py-24"
    >
      {/* Subtle Giant Background Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-10 flex select-none justify-center overflow-hidden text-[120px] font-extrabold leading-none tracking-tight text-light-green-100/[0.06] sm:text-[220px] lg:text-[280px]"
      >
        SIPANDU
      </div>

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Heading on Mobile first (matching 02 — Landing Page Mobile 390px) */}
        <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-baltic-blue-100 lg:hidden">
          Mulai Menabung Sampah dalam 3 Langkah Mudah
        </h2>

        {/* Left: Dark Portal Saldo Preview Card */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl bg-baltic-blue-100 p-6 text-white shadow-2xl sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex rounded-full bg-baltic-blue-200 px-3.5 py-1.5 text-xs font-bold text-light-green-500">
                Tabungan Warga PKK
              </span>
              <span className="font-mono text-xs font-semibold text-baltic-blue-800">
                W-001 • Aktif
              </span>
            </div>

            <div className="mt-7">
              <div className="text-xs font-medium text-baltic-blue-800">
                Saldo Tabungan Tersedia
              </div>
              <div className="mt-1 text-4xl font-extrabold tracking-tight text-white sm:text-[42px]">
                {formatRupiah(248500)}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-baltic-blue-300 px-3 py-1 text-xs font-semibold text-light-green-800">
                  {previewKg} Kg Terkumpul
                </span>
                <span className="rounded-full bg-baltic-blue-300 px-3 py-1 text-xs font-semibold text-tropical-teal-900">
                  {previewUnit} Buah Terkumpul
                </span>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-2">
              <Link
                href={isLoggedIn ? dashboardHref : '/login'}
                className="flex-1 rounded-full bg-baltic-blue-200 py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-baltic-blue-300"
              >
                Cek Riwayat
              </Link>
              <Link
                href={isLoggedIn ? dashboardHref : '/login'}
                className="flex-1 rounded-full bg-baltic-blue-200 py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-baltic-blue-300"
              >
                Cetak Struk
              </Link>
              <a
                href="#daftar-harga"
                className="flex-1 rounded-full bg-baltic-blue-200 py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-baltic-blue-300"
              >
                Daftar Harga
              </a>
              <Link
                href={isLoggedIn ? dashboardHref : '/register'}
                aria-label="Daftar atau buka portal"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-light-green-500 text-baltic-blue-100 transition-colors hover:bg-light-green-400"
              >
                <Plus className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Heading + 3 Steps (High contrast baltic-blue-100 text on light-green) */}
        <div className="space-y-8 lg:col-span-7">
          <h2 className="hidden text-3xl font-extrabold leading-tight tracking-tight text-baltic-blue-100 lg:block lg:text-4xl">
            Mulai Menabung Sampah dalam 3 Langkah Mudah
          </h2>

          <ol className="space-y-6">
            {STEPS.map((step) => (
              <li key={step.num} className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-baltic-blue-100 font-mono text-sm font-extrabold text-light-green-500 shadow-sm sm:h-12 sm:w-12">
                  {step.num}
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-baltic-blue-100 sm:text-lg">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-baltic-blue-200">
                    {step.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
