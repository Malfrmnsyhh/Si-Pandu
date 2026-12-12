// src/types/next-auth.d.ts
// Augmentasi tipe NextAuth v5 untuk RBAC 3 role (ADMIN, PETUGAS, NASABAH)

import type { Role } from '@prisma/client';
import type { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface User {
    id: string;
    username: string;
    nama: string;
    email?: string | null;
    emailVerifiedAt?: string | null;
    role: Role;
    nasabahId?: number | null;
  }

  interface Session {
    user: {
      id: string;
      username: string;
      nama: string;
      email?: string | null;
      emailVerifiedAt?: string | null;
      role: Role;
      nasabahId?: number | null;
    } & DefaultSession['user'];
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    id: string;
    username: string;
    nama: string;
    email?: string | null;
    emailVerifiedAt?: string | null;
    role: Role;
    nasabahId?: number | null;
  }
}
