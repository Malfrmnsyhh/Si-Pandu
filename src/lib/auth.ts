// src/lib/auth.ts
// Konfigurasi NextAuth.js v5 lengkap (Node Runtime) dengan Credentials + bcrypt + rate limit

import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { authConfig } from './auth.config';
import { checkRateLimit, clearRateLimit } from './rate-limit';

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const rawUsername = String(credentials?.username ?? '').trim();
        const rawPassword = String(credentials?.password ?? '');
        if (!rawUsername || !rawPassword) return null;

        const rateKey = `login:${rawUsername.toLowerCase()}`;
        const limit = checkRateLimit(rateKey, 10, 5 * 60 * 1000); // maks 10 percobaan / 5 menit
        if (!limit.allowed) {
          return null;
        }

        const user = await prisma.user.findFirst({
          where: {
            OR: [
              { username: { equals: rawUsername, mode: 'insensitive' } },
              { email: { equals: rawUsername.toLowerCase(), mode: 'insensitive' } },
            ],
          },
          include: {
            nasabah: { select: { id: true, aktif: true } },
          },
        });

        if (!user || !user.aktif) return null;
        if (user.role === 'NASABAH' && user.nasabah && !user.nasabah.aktif) {
          return null;
        }

        const isValidPassword = await bcrypt.compare(rawPassword, user.password);
        if (!isValidPassword) return null;

        clearRateLimit(rateKey);

        return {
          id: String(user.id),
          username: user.username,
          nama: user.nama,
          name: user.nama,
          email: user.email,
          emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
          role: user.role,
          nasabahId: user.nasabahId,
        };
      },
    }),
  ],
});
