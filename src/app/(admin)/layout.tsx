// src/app/(admin)/layout.tsx
// Layout Admin & Petugas (Desktop Sidebar + Mobile Drawer + TopNavbar)

import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/rbac';
import { formatTanggalIndo } from '@/lib/utils';
import Sidebar from '@/components/Sidebar';
import TopNavbar from '@/components/TopNavbar';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();

  if (!user) {
    redirect('/login');
  }
  if (user.role === 'NASABAH') {
    redirect('/portal');
  }

  const tanggalHariIni = formatTanggalIndo(new Date());

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0">
        <Sidebar role={user.role} nama={user.nama} />
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar
          adminName={user.nama}
          role={user.role}
          tanggalHariIni={tanggalHariIni}
          emailVerified={Boolean(user.emailVerifiedAt)}
        />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
