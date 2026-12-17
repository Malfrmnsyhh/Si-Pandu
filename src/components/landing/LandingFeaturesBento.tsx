'use client';
// src/components/landing/LandingFeaturesBento.tsx
// 4 Kartu Bento Vertikal bergradien progresif dengan stagger PopIn & hover lift halus

import { FadeIn, StaggerContainer, StaggerItem } from '@/components/motion/MotionPrimitives';

export interface LandingFeaturesBentoProps {
  katalogCount: number;
}

export default function LandingFeaturesBento({ katalogCount }: LandingFeaturesBentoProps) {
  return (
    <section id="fitur" className="scroll-mt-20 bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header FadeIn */}
        <FadeIn direction="up" distance={18}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full bg-baltic-blue-500 px-4 py-1.5 text-xs font-bold text-white">
              Fitur Utama
            </span>
            <p className="text-sm font-medium text-baltic-blue-300">
              Semua yang dibutuhkan warga &amp; pengurus bank sampah.
            </p>
          </div>

          <h2 className="mt-5 max-w-4xl text-2xl font-extrabold leading-tight tracking-tight text-baltic-blue-100 sm:text-4xl">
            Wujudkan <span className="text-tropical-teal-500">transparansi kas</span> dan kelola{' '}
            <span className="text-brand-emerald-500">bank sampah modern</span> dalam satu platform
            terpadu.
          </h2>
        </FadeIn>

        {/* 4 Progressive Gradient Bento Cards */}
        <StaggerContainer
          staggerChildren={0.08}
          className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {/* Card 1: tea-green -> light-green */}
          <StaggerItem pop initialScale={0.95} hoverY={-6} className="h-full">
            <article className="relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-b from-tea-green-500 to-light-green-500 p-6 transition-shadow duration-300 hover:shadow-xl sm:min-h-[340px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-5 top-1/2 flex -translate-y-1/2 items-end gap-3 opacity-15"
              >
                <span className="h-16 w-8 rounded-t-lg bg-light-green-100" />
                <span className="h-24 w-8 rounded-t-lg bg-light-green-100" />
                <span className="h-32 w-8 rounded-t-lg bg-light-green-100" />
              </div>

              <h3 className="relative z-10 text-xl font-extrabold leading-snug text-baltic-blue-100">
                Setor Multi-Item 1 Nota
              </h3>
              <p className="relative z-10 text-sm leading-relaxed text-baltic-blue-200">
                Satu kali timbang, semua jenis sampah (kg &amp; buah terpisah rapi) tercetak dalam 1
                struk resmi.
              </p>
            </article>
          </StaggerItem>

          {/* Card 2: light-green -> brand-emerald */}
          <StaggerItem pop initialScale={0.95} hoverY={-6} className="h-full">
            <article className="relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-b from-light-green-500 to-brand-emerald-500 p-6 transition-shadow duration-300 hover:shadow-xl sm:min-h-[340px]">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 select-none text-[130px] font-extrabold leading-none text-light-green-100/15"
              >
                Rp
              </span>

              <h3 className="relative z-10 text-xl font-extrabold leading-snug text-baltic-blue-100">
                Tabungan &amp; Cair Tunai
              </h3>
              <p className="relative z-10 text-sm leading-relaxed text-baltic-blue-200">
                Pilih langsung masuk saldo tabungan atau terima tunai fisik di sekretariat tanpa
                potongan.
              </p>
            </article>
          </StaggerItem>

          {/* Card 3: brand-emerald -> tropical-teal */}
          <StaggerItem pop initialScale={0.95} hoverY={-6} className="h-full">
            <article className="relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-b from-brand-emerald-500 to-tropical-teal-500 p-6 transition-shadow duration-300 hover:shadow-xl sm:min-h-[340px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 h-36 w-36 -translate-y-1/2 rounded-full border-[18px] border-baltic-blue-100/15"
              />

              <h3 className="relative z-10 text-xl font-extrabold leading-snug text-baltic-blue-100">
                Katalog {katalogCount} Jenis Sampah
              </h3>
              <p className="relative z-10 text-sm leading-relaxed text-baltic-blue-100">
                Harga beli transparan mengacu standar BSI Surabaya, mudah dicari kapan saja.
              </p>
            </article>
          </StaggerItem>

          {/* Card 4: tropical-teal -> baltic-blue */}
          <StaggerItem pop initialScale={0.95} hoverY={-6} className="h-full">
            <article className="relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-b from-tropical-teal-500 to-baltic-blue-500 p-6 transition-shadow duration-300 hover:shadow-xl sm:min-h-[340px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 top-1/2 h-32 w-48 -translate-y-1/2 rounded-2xl bg-white/10"
              />

              <h3 className="relative z-10 text-xl font-extrabold leading-snug text-white">
                Portal Warga Mandiri
              </h3>
              <p className="relative z-10 text-sm leading-relaxed text-brand-emerald-900">
                Cek saldo, total sampah terkumpul, dan cetak ulang struk pribadi langsung dari HP.
              </p>
            </article>
          </StaggerItem>
        </StaggerContainer>
      </div>
    </section>
  );
}
