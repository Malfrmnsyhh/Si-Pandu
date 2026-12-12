// src/app/api/auth/register/verify/route.ts
// POST /api/auth/register/verify - Verifikasi OTP registrasi warga & aktifkan akun + nasabah

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError } from '@/lib/api-response';
import { verifyEmailOtp } from '@/lib/otp';
import { checkRateLimit } from '@/lib/rate-limit';

const SchemaVerifyRegister = z.object({
  email: z.string().trim().email('Email tidak valid').transform((v) => v.toLowerCase()),
  code: z.string().trim().regex(/^\d{6}$/, 'Kode OTP harus tepat 6 digit angka'),
});

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const limit = checkRateLimit(`register-verify:${ip}`, 15, 10 * 60 * 1000);
    if (!limit.allowed) {
      return apiError(
        `Terlalu banyak percobaan. Coba lagi dalam ${limit.retryAfterSeconds} detik.`,
        429
      );
    }

    const body = await request.json();
    const { email, code } = SchemaVerifyRegister.parse(body);

    const user = await prisma.user.findUnique({
      where: { email },
      include: { nasabah: { select: { id: true, kodeNasabah: true } } },
    });

    if (!user) {
      return apiError('Data pendaftaran tidak ditemukan.', 404);
    }

    if (user.aktif && user.emailVerifiedAt) {
      return apiOk(
        {
          username: user.username,
          kodeNasabah: user.nasabah?.kodeNasabah ?? null,
          alreadyActive: true,
        },
        { message: 'Akun Anda sudah aktif. Silakan masuk ke portal.' }
      );
    }

    const verified = await verifyEmailOtp({
      userId: user.id,
      code,
      purpose: 'AKTIVASI',
      consume: true,
    });

    if (!verified.valid) {
      return apiError(verified.error || 'Kode OTP tidak valid.', 400);
    }

    const now = new Date();
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { aktif: true, emailVerifiedAt: now },
      });
      if (user.nasabahId) {
        await tx.nasabah.update({
          where: { id: user.nasabahId },
          data: { aktif: true },
        });
      }
    });

    return apiOk(
      {
        username: user.username,
        kodeNasabah: user.nasabah?.kodeNasabah ?? null,
        activated: true,
      },
      {
        message: `Akun warga berhasil diaktifkan! Kode Warga Anda adalah ${user.nasabah?.kodeNasabah ?? '-'}.`,
      }
    );
  } catch (err) {
    return handleApiError(err, 'POST /api/auth/register/verify');
  }
}
