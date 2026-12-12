// src/app/page.tsx
// Halaman root "/" — redirect otomatis sesuai role sesi

import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/rbac';

export default async function RootPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }
  if (user.role === 'NASABAH') {
    redirect('/portal');
  }
  redirect('/dashboard');
}
