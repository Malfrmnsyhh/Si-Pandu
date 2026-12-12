// src/middleware.ts
// Edge-safe NextAuth v5 JWT verification + proteksi route berbasis 3 Role (ADMIN, PETUGAS, NASABAH)

import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig } from '@/lib/auth.config';

const { auth } = NextAuth(authConfig);

// Halaman publik yang bebas diakses tanpa login
const PUBLIC_OPEN_PATHS = ['/'];
// Halaman autentikasi yang redirect ke dashboard/portal jika user sudah login
const AUTH_ONLY_GUEST_PATHS = ['/login', '/register', '/lupa-password'];
const ADMIN_ONLY_PATHS = ['/pengguna'];
const STAFF_PATHS = [
  '/dashboard',
  '/nasabah',
  '/setor',
  '/tabungan',
  '/katalog',
  '/penjualan',
  '/laporan',
  '/pengguna',
  '/profil',
];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;
  const isLoggedIn = Boolean(session?.user?.id);
  const role = session?.user?.role;

  // Landing page "/" selalu dapat diakses baik tamu maupun pengguna yang sudah login
  if (PUBLIC_OPEN_PATHS.includes(pathname)) {
    return NextResponse.next();
  }

  const isGuestAuthPage = AUTH_ONLY_GUEST_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  // Belum login: hanya boleh akses halaman publik / guest auth
  if (!isLoggedIn) {
    if (isGuestAuthPage) return NextResponse.next();
    const loginUrl = new URL('/login', req.nextUrl);
    if (pathname !== '/login') {
      loginUrl.searchParams.set('next', pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Sudah login & buka halaman login/register/lupa-password → arahkan sesuai role
  if (isGuestAuthPage) {
    const dest = role === 'NASABAH' ? '/portal' : '/dashboard';
    return NextResponse.redirect(new URL(dest, req.nextUrl));
  }

  // Halaman verifikasi email boleh diakses semua role yang sudah login
  if (pathname === '/verifikasi' || pathname.startsWith('/verifikasi/')) {
    return NextResponse.next();
  }

  // Proteksi role NASABAH: tidak boleh masuk halaman admin/petugas
  if (role === 'NASABAH') {
    const triesStaffRoute = STAFF_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
    if (triesStaffRoute) {
      return NextResponse.redirect(new URL('/portal', req.nextUrl));
    }
    return NextResponse.next();
  }

  // Proteksi role ADMIN / PETUGAS: tidak masuk portal warga
  if (pathname === '/portal' || pathname.startsWith('/portal/')) {
    return NextResponse.redirect(new URL('/dashboard', req.nextUrl));
  }

  // Proteksi khusus ADMIN (misal /pengguna)
  if (role === 'PETUGAS') {
    const isAdminOnly = ADMIN_ONLY_PATHS.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`)
    );
    if (isAdminOnly) {
      return NextResponse.redirect(new URL('/dashboard', req.nextUrl));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)'],
};
