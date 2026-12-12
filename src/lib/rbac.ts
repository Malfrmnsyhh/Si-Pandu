// src/lib/rbac.ts
// Helper otorisasi Role-Based Access Control (RBAC) untuk Route Handlers & Server Components

import type { Role } from '@prisma/client';
import type { NextResponse } from 'next/server';
import { auth } from './auth';
import { apiError } from './api-response';

export interface SessionUser {
  id: number;
  username: string;
  nama: string;
  email: string | null;
  emailVerifiedAt: string | null;
  role: Role;
  nasabahId: number | null;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const id = Number.parseInt(session.user.id, 10);
  if (!Number.isSafeInteger(id) || id <= 0) return null;

  return {
    id,
    username: session.user.username,
    nama: session.user.nama || session.user.name || 'Pengguna',
    email: session.user.email || null,
    emailVerifiedAt: session.user.emailVerifiedAt ?? null,
    role: session.user.role,
    nasabahId: session.user.nasabahId ?? null,
  };
}

export async function requireAuth(): Promise<
  { user: SessionUser; error: null } | { user: null; error: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return { user: null, error: apiError('Sesi login tidak valid. Silakan masuk kembali.', 401) };
  }
  return { user, error: null };
}

export async function requireRole(
  allowedRoles: Role[]
): Promise<{ user: SessionUser; error: null } | { user: null; error: NextResponse }> {
  const { user, error } = await requireAuth();
  if (error || !user) {
    return { user: null, error: error! };
  }
  if (!allowedRoles.includes(user.role)) {
    return {
      user: null,
      error: apiError('Anda tidak memiliki izin untuk mengakses tindakan ini.', 403),
    };
  }
  return { user, error: null };
}
