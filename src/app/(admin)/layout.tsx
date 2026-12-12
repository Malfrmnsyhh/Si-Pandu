// src/app/(admin)/layout.tsx
// Layout yang dibungkus Sidebar + TopNavbar untuk semua halaman admin

import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { formatTanggalIndo } from '@/lib/utils';
import Sidebar from '@/components/Sidebar';
import TopNavbar from '@/components/TopNavbar';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  // Guard: Jika belum login, redirect ke halaman login
  if (!session) {
    redirect('/login');
  }

  const tanggalHariIni = formatTanggalIndo(new Date());

  return (
    <div className="d-flex" style={{ minHeight: '100vh' }}>
      <Sidebar />
      <main id="content" className="flex-grow-1" style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <TopNavbar adminName={session.user?.name ?? 'Admin PKK'} tanggalHariIni={tanggalHariIni} />
        <div className="p-3 p-lg-4 flex-grow-1">
          {children}
        </div>
      </main>
    </div>
  );
}
