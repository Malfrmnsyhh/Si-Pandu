// src/app/page.tsx
// Landing Page Publik Si Pandu v2.0 — Server Component (tanpa "use client") dengan MotionProvider

import { MessageCircle } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/rbac';
import { buildAdminWaHref } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { FadeIn, MotionProvider, TapScale } from '@/components/motion/MotionPrimitives';
import PublicKatalogShowcase, {
  type PublicKatalogItem,
} from '@/components/features/PublicKatalogShowcase';
import LandingNavbar from '@/components/landing/LandingNavbar';
import LandingHero, { type LatestSetoranPreview } from '@/components/landing/LandingHero';
import LandingTrustStrip from '@/components/landing/LandingTrustStrip';
import LandingFeaturesBento from '@/components/landing/LandingFeaturesBento';
import LandingStepsAccent from '@/components/landing/LandingStepsAccent';
import LandingCtaFooter from '@/components/landing/LandingCtaFooter';

export const dynamic = 'force-dynamic';

interface LandingLiveData {
  katalog: PublicKatalogItem[];
  totalWarga: number;
  totalKg: number;
  totalUnit: number;
  totalSaldoWarga: number;
  latestSetoran: LatestSetoranPreview | null;
}

async function getLandingData(): Promise<LandingLiveData> {
  try {
    const [katalog, totalWarga, aggNasabah, latestSetoran] = await Promise.all([
      prisma.kategoriSampah.findMany({
        where: { aktif: true },
        orderBy: [{ kategori: 'asc' }, { nama: 'asc' }],
        select: {
          id: true,
          kode: true,
          kategori: true,
          nama: true,
          hargaBeli: true,
          satuan: true,
          deskripsi: true,
        },
      }),
      prisma.nasabah.count({ where: { aktif: true } }),
      prisma.nasabah.aggregate({
        _sum: {
          totalSampahKg: true,
          totalSampahUnit: true,
          saldo: true,
        },
        where: { aktif: true },
      }),
      prisma.setoran.findFirst({
        where: { status: 'AKTIF' },
        orderBy: { tanggal: 'desc' },
        select: { kodeNota: true, totalRupiah: true },
      }),
    ]);

    return {
      katalog,
      totalWarga,
      totalKg: aggNasabah._sum.totalSampahKg ?? 0,
      totalUnit: aggNasabah._sum.totalSampahUnit ?? 0,
      totalSaldoWarga: aggNasabah._sum.saldo ?? 0,
      latestSetoran,
    };
  } catch {
    return {
      katalog: [],
      totalWarga: 0,
      totalKg: 0,
      totalUnit: 0,
      totalSaldoWarga: 0,
      latestSetoran: null,
    };
  }
}

export default async function LandingPage() {
  const [user, data] = await Promise.all([getSessionUser(), getLandingData()]);
  const isLoggedIn = Boolean(user);
  const role = user?.role ?? null;
  const dashboardHref = role === 'NASABAH' ? '/portal' : '/dashboard';
  const katalogCount = data.katalog.length || 57;

  return (
    <MotionProvider>
      <div className="min-h-screen overflow-x-clip bg-white text-baltic-blue-100">
        {/* 1. Sticky Light Navbar */}
        <LandingNavbar isLoggedIn={isLoggedIn} role={role} dashboardHref={dashboardHref} />

        <main>
          {/* 2. Split Hero + Floating Cards Composition */}
          <LandingHero
            isLoggedIn={isLoggedIn}
            role={role}
            dashboardHref={dashboardHref}
            katalogCount={katalogCount}
            totalWarga={data.totalWarga}
            totalKg={data.totalKg}
            totalUnit={data.totalUnit}
            totalSaldoWarga={data.totalSaldoWarga}
            latestSetoran={data.latestSetoran}
          />

          {/* 3. Trust Strip */}
          <LandingTrustStrip />

          {/* 4. Bento 4-Column Features */}
          <LandingFeaturesBento katalogCount={katalogCount} />

          {/* 5. 3 Langkah Mudah (Light-Green Accent Block) */}
          <LandingStepsAccent
            isLoggedIn={isLoggedIn}
            dashboardHref={dashboardHref}
            totalKg={data.totalKg}
            totalUnit={data.totalUnit}
          />

          {/* 6. Daftar Harga Populer BSI (Live DB) & Jadwal Pos Bank Sampah */}
          <section id="daftar-harga" className="scroll-mt-20 bg-tea-green-900 py-16 sm:py-24">
            <span id="katalog" className="sr-only" />
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <FadeIn direction="up" distance={16} className="mb-10 space-y-3">
                <span className="inline-flex items-center rounded-full bg-baltic-blue-500 px-4 py-1.5 text-xs font-bold text-white">
                  Daftar Harga &amp; Operasional
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight text-baltic-blue-100 sm:text-4xl">
                  Daftar Harga Populer BSI &amp; Jadwal Pos Bank Sampah
                </h2>
              </FadeIn>

              <div className="grid items-start gap-6 lg:grid-cols-12">
                {/* Left: Live Searchable Katalog Table Card */}
                <div className="lg:col-span-7 xl:col-span-8">
                  <PublicKatalogShowcase items={data.katalog} />
                </div>

                {/* Right: Jadwal Penimbangan & Lokasi Sekretariat */}
                <FadeIn
                  direction="up"
                  distance={18}
                  delay={0.1}
                  className="lg:col-span-5 xl:col-span-4"
                >
                  <aside
                    id="jadwal"
                    className="scroll-mt-24 rounded-3xl border border-baltic-blue-900 bg-white p-6 shadow-sm"
                  >
                    <span className="inline-flex rounded-full bg-tea-green-800 px-3.5 py-1 text-[11px] font-extrabold tracking-wide text-light-green-100">
                      OPERASIONAL POS BANK SAMPAH
                    </span>

                    <h3 className="mt-4 text-xl font-extrabold leading-snug text-baltic-blue-100">
                      Jadwal Penimbangan &amp; Lokasi Sekretariat
                    </h3>

                    <div className="mt-5 space-y-3.5">
                      <div className="rounded-2xl border border-tea-green-700 bg-tea-green-900 p-4">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-baltic-blue-500">
                          Hari &amp; Jam Operasional
                        </div>
                        <div className="mt-1 text-sm font-extrabold text-baltic-blue-100">
                          Setiap Rabu • 08.00 – 11.30 WIB
                        </div>
                        <div className="mt-1 text-xs text-baltic-blue-300">
                          Melayani setor sampah terpilah &amp; pencairan tunai fisik.
                        </div>
                      </div>

                      <div className="rounded-2xl border border-baltic-blue-900/70 bg-slate-50 p-4">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-baltic-blue-500">
                          Lokasi Pos Bank Sampah
                        </div>
                        <div className="mt-1 text-sm font-extrabold text-baltic-blue-100">
                          Bank Sampah Rukun Jaya RT 02 RW 03 Jambangan
                        </div>
                        <div className="mt-1 text-xs leading-relaxed text-baltic-blue-300">
                          Jl. Jambangan Sawah No 15, Surabaya, Jawa Timur 60232
                        </div>
                      </div>
                    </div>

                    <p className="mt-4 text-xs leading-relaxed text-baltic-blue-300">
                      Pencairan saldo dilakukan tunai langsung di sekretariat bank sampah tanpa potongan
                      biaya admin maupun payment gateway.
                    </p>

                    <TapScale className="mt-5">
                      <Button asChild variant="pillPrimary" size="pill" className="w-full">
                        <a
                          href={buildAdminWaHref('Halo Pengurus Bank Sampah Si Pandu')}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Hubungi Pengurus via WhatsApp</span>
                        </a>
                      </Button>
                    </TapScale>
                  </aside>
                </FadeIn>
              </div>
            </div>
          </section>
        </main>

        {/* 7. Dark Final CTA Banner & 4-Column Footer */}
        <LandingCtaFooter isLoggedIn={isLoggedIn} role={role} dashboardHref={dashboardHref} />
      </div>
    </MotionProvider>
  );
}
