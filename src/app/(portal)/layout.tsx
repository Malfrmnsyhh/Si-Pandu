// src/app/(portal)/layout.tsx
// Layout khusus role NASABAH (Portal Warga mobile-first)

import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/rbac';
import PortalHeader from '@/components/features/PortalHeader';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.role !== 'NASABAH') redirect('/dashboard');

  const nasabah = user.nasabahId
    ? await prisma.nasabah.findUnique({
        where: { id: user.nasabahId },
        select: { kodeNasabah: true, nama: true },
      })
    : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalHeader
        nama={nasabah?.nama ?? user.nama}
        kodeNasabah={nasabah?.kodeNasabah ?? user.username.toUpperCase()}
        emailVerified={Boolean(user.emailVerifiedAt)}
      />
      <main className="mx-auto max-w-4xl px-4 py-6">{children}</main>
    </div>
  );
}
