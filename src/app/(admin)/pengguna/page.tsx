// src/app/(admin)/pengguna/page.tsx
// Halaman Kelola Pengguna & Petugas (khusus ADMIN)

import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/rbac';
import PenggunaManager from '@/components/features/PenggunaManager';

export const dynamic = 'force-dynamic';

export default async function PenggunaPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect('/login');
  if (sessionUser.role !== 'ADMIN') redirect('/dashboard');

  const users = await prisma.user.findMany({
    orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      username: true,
      nama: true,
      email: true,
      emailVerifiedAt: true,
      role: true,
      aktif: true,
      nasabah: { select: { kodeNasabah: true } },
    },
  });

  return (
    <div className="space-y-6">
      <PenggunaManager
        currentUserId={sessionUser.id}
        users={users.map((u) => ({
          id: u.id,
          username: u.username,
          nama: u.nama,
          email: u.email,
          emailVerifiedAt: u.emailVerifiedAt ? u.emailVerifiedAt.toISOString() : null,
          role: u.role,
          aktif: u.aktif,
          kodeNasabah: u.nasabah?.kodeNasabah ?? null,
        }))}
      />
    </div>
  );
}
