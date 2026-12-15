'use client';
// src/components/landing/LandingTrustStrip.tsx
// Baris 5 keunggulan standar sistem Bank Sampah Si Pandu dengan staggered reveal

import { FadeIn, StaggerContainer, StaggerItem } from '@/components/motion/MotionPrimitives';

const TRUST_ITEMS = [
  'Standar Harga BSI',
  'Pembukuan Atomik',
  'Struk Thermal 58/80mm',
  'Keamanan Akses RBAC',
  'Pembukuan Kas Transparan',
] as const;

export default function LandingTrustStrip() {
  return (
    <section
      aria-label="Standar Pengelolaan Sistem"
      className="border-y border-baltic-blue-900/70 bg-white py-8 sm:py-10"
    >
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <FadeIn direction="up" distance={10} duration={0.4}>
          <p className="text-xs font-bold uppercase tracking-wider text-baltic-blue-500">
            Standar Pengelolaan &amp; Keunggulan Sistem
          </p>
        </FadeIn>

        <StaggerContainer
          staggerChildren={0.08}
          className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:justify-between lg:px-4"
        >
          {TRUST_ITEMS.map((item) => (
            <StaggerItem key={item} direction="up" distance={12} duration={0.4}>
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-baltic-blue-300">
                <span
                  className="h-2 w-2 shrink-0 rounded-full bg-tropical-teal-500"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
