// src/app/api/auth/register/resend/route.ts
// POST /api/auth/register/resend - Kirim ulang OTP registrasi untuk akun yang belum diverifikasi

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError } from '@/lib/api-response';
import { issueEmailOtp } from '@/lib/otp';
import { checkRateLimit } from '@/lib/rate-limit';

const SchemaResend = z.object({
  email: z.string().trim().email('Email tidak valid').transform((v) => v.toLowerCase()),
});

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const limit = checkRateLimit(`register-resend:${ip}`, 8, 10 * 60 * 1000);
    if (!limit.allowed) {
      return apiError(
        `Terlalu banyak permintaan. Coba lagi dalam ${limit.retryAfterSeconds} detik.`,
        429
      );
    }

    const body = await request.json();
    const { email } = SchemaResend.parse(body);

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, nama: true, email: true, aktif: true, emailVerifiedAt: true },
    });

    if (!user || !user.email || (user.aktif && user.emailVerifiedAt)) {
      return apiError('Akun tidak ditemukan atau sudah terverifikasi sebelumnya.', 400);
    }

    const issued = await issueEmailOtp({
      userId: user.id,
      email: user.email,
      nama: user.nama,
      purpose: 'AKTIVASI',
    });

    if (!issued.ok) {
      return apiError(issued.error || 'Gagal mengirim ulang OTP.', 429);
    }

    return apiOk(
      {
        sent: true,
        provider: issued.provider,
        ...(issued.devCode ? { devCode: issued.devCode } : {}),
      },
      { message: `Kode OTP baru telah dikirim ke ${user.email}.` }
    );
  } catch (err) {
    return handleApiError(err, 'POST /api/auth/register/resend');
  }
}
