// src/app/(admin)/profil/page.tsx
// Halaman Profil & Keamanan Akun Admin / Petugas

import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/rbac';
import ProfilAccountPanel from '@/components/features/ProfilAccountPanel';

export const dynamic = 'force-dynamic';

export default async function ProfilPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect('/login');

  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      username: true,
      nama: true,
      email: true,
      emailVerifiedAt: true,
      role: true,
    },
  });

  if (!dbUser) redirect('/login');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Profil &amp; Keamanan Akun
        </h1>
        <p className="text-sm text-muted-foreground">
          Kelola alamat email verifikasi OTP dan kata sandi akun Anda.
        </p>
      </div>

      <ProfilAccountPanel
        user={{
          username: dbUser.username,
          nama: dbUser.nama,
          email: dbUser.email,
          emailVerifiedAt: dbUser.emailVerifiedAt ? dbUser.emailVerifiedAt.toISOString() : null,
          role: dbUser.role,
        }}
      />
    </div>
  );
}
