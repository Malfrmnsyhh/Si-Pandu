// src/middleware.ts
// Edge-safe NextAuth v5 JWT verification + proteksi route berbasis 3 Role (ADMIN, PETUGAS, NASABAH)

import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig } from '@/lib/auth.config';

const { auth } = NextAuth(authConfig);

const PUBLIC_PATHS = ['/login', '/lupa-password'];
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

  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  // Belum login: hanya boleh akses halaman publik
  if (!isLoggedIn) {
    if (isPublic) return NextResponse.next();
    const loginUrl = new URL('/login', req.nextUrl);
    if (pathname !== '/' && pathname !== '/login') {
      loginUrl.searchParams.set('next', pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Sudah login & buka halaman login/lupa-password → arahkan sesuai role
  if (isPublic) {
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
