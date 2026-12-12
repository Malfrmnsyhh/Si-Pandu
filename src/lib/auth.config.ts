// src/lib/auth.config.ts
// Konfigurasi NextAuth v5 yang aman dijalankan di Edge Runtime (middleware)

import type { NextAuthConfig } from 'next-auth';
import type { Role } from '@prisma/client';

export const authConfig: NextAuthConfig = {
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  trustHost: true,
  providers: [],
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 jam
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.nama = user.nama;
        token.name = user.nama;
        token.email = user.email ?? null;
        token.emailVerifiedAt = user.emailVerifiedAt ?? null;
        token.role = user.role;
        token.nasabahId = user.nasabahId ?? null;
      }

      if (trigger === 'update' && session) {
        const s = session as {
          nama?: string;
          email?: string | null;
          emailVerifiedAt?: string | null;
        };
        if (typeof s.nama === 'string') {
          token.nama = s.nama;
          token.name = s.nama;
        }
        if (s.email !== undefined) {
          token.email = s.email;
        }
        if (s.emailVerifiedAt !== undefined) {
          token.emailVerifiedAt = s.emailVerifiedAt;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = String(token.id ?? '');
        session.user.username = String(token.username ?? '');
        session.user.nama = String(token.nama ?? token.name ?? '');
        session.user.name = session.user.nama;
        session.user.email = (token.email as string | null) ?? '';
        session.user.emailVerifiedAt = (token.emailVerifiedAt as string | null) ?? null;
        session.user.role = (token.role as Role) ?? 'NASABAH';
        session.user.nasabahId = (token.nasabahId as number | null) ?? null;
      }
      return session;
    },
  },
};
