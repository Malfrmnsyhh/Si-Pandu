// src/app/api/auth/reset-password/route.ts
// POST /api/auth/reset-password - Verifikasi OTP RESET_PASSWORD dan simpan kata sandi baru

import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError } from '@/lib/api-response';
import { verifyEmailOtp } from '@/lib/otp';
import { checkRateLimit } from '@/lib/rate-limit';

const SchemaResetPassword = z.object({
  identifier: z.string().trim().min(1, 'Username atau email wajib diisi'),
  code: z.string().trim().regex(/^\d{6}$/, 'Kode OTP harus berupa 6 digit angka'),
  newPassword: z.string().min(6, 'Kata sandi baru minimal 6 karakter'),
});

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const limit = checkRateLimit(`reset-pw:${ip}`, 15, 10 * 60 * 1000);
    if (!limit.allowed) {
      return apiError(
        `Terlalu banyak percobaan. Coba lagi dalam ${limit.retryAfterSeconds} detik.`,
        429
      );
    }

    const body = await request.json();
    const { identifier, code, newPassword } = SchemaResetPassword.parse(body);

    const user = await prisma.user.findFirst({
      where: {
        aktif: true,
        OR: [
          { username: { equals: identifier, mode: 'insensitive' } },
          { email: { equals: identifier.toLowerCase(), mode: 'insensitive' } },
        ],
      },
      select: { id: true, emailVerifiedAt: true },
    });

    if (!user) {
      return apiError('Kode OTP tidak valid atau sudah kedaluwarsa.', 400);
    }

    const verified = await verifyEmailOtp({
      userId: user.id,
      code,
      purpose: 'RESET_PASSWORD',
      consume: true,
    });

    if (!verified.valid) {
      return apiError(verified.error || 'Kode OTP tidak valid.', 400);
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: passwordHash,
        ...(user.emailVerifiedAt ? {} : { emailVerifiedAt: new Date() }),
      },
    });

    return apiOk(
      { reset: true },
      { message: 'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.' }
    );
  } catch (error) {
    return handleApiError(error, 'POST /api/auth/reset-password');
  }
}
