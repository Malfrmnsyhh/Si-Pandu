// src/app/api/auth/otp/request/route.ts
// POST /api/auth/otp/request - Kirim OTP 6 digit untuk AKTIVASI, RESET_PASSWORD, atau UBAH_EMAIL

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError } from '@/lib/api-response';
import { getSessionUser } from '@/lib/rbac';
import { issueEmailOtp } from '@/lib/otp';
import { checkRateLimit } from '@/lib/rate-limit';

const SchemaRequestOtp = z.object({
  purpose: z.enum(['AKTIVASI', 'RESET_PASSWORD', 'UBAH_EMAIL']),
  identifier: z.string().trim().min(1).optional(), // username atau email (wajib untuk RESET_PASSWORD)
  newEmail: z.string().trim().email('Format alamat email tidak valid').optional(),
});

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const ipLimit = checkRateLimit(`otp-req:${ip}`, 12, 10 * 60 * 1000);
    if (!ipLimit.allowed) {
      return apiError(
        `Terlalu banyak permintaan kode OTP. Coba lagi dalam ${ipLimit.retryAfterSeconds} detik.`,
        429
      );
    }

    const body = await request.json();
    const { purpose, identifier, newEmail } = SchemaRequestOtp.parse(body);

    if (purpose === 'RESET_PASSWORD') {
      if (!identifier) {
        return apiError('Masukkan username atau email akun Anda.', 400);
      }

      const user = await prisma.user.findFirst({
        where: {
          aktif: true,
          OR: [
            { username: { equals: identifier, mode: 'insensitive' } },
            { email: { equals: identifier.toLowerCase(), mode: 'insensitive' } },
          ],
        },
        select: { id: true, nama: true, email: true },
      });

      // Pesan generik untuk mencegah user enumeration jika akun/email tidak ditemukan
      if (!user || !user.email) {
        return apiOk(
          { sent: true },
          {
            message:
              'Jika akun dan alamat email terdaftar, kode OTP 6 digit telah dikirimkan ke email Anda.',
          }
        );
      }

      const issued = await issueEmailOtp({
        userId: user.id,
        email: user.email,
        nama: user.nama,
        purpose: 'RESET_PASSWORD',
      });

      if (!issued.ok) {
        return apiError(issued.error || 'Gagal mengirim OTP', 429);
      }

      return apiOk(
        {
          sent: true,
          provider: issued.provider,
          ...(issued.devCode ? { devCode: issued.devCode } : {}),
        },
        {
          message:
            'Jika akun dan alamat email terdaftar, kode OTP 6 digit telah dikirimkan ke email Anda.',
        }
      );
    }

    // Untuk AKTIVASI dan UBAH_EMAIL wajib sudah login
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return apiError('Silakan masuk terlebih dahulu.', 401);
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { id: true, nama: true, email: true, emailVerifiedAt: true },
    });
    if (!dbUser) {
      return apiError('Akun tidak ditemukan.', 404);
    }

    let targetEmail = dbUser.email;

    if (purpose === 'UBAH_EMAIL') {
      if (!newEmail) {
        return apiError('Masukkan alamat email baru yang valid.', 400);
      }
      const normalized = newEmail.toLowerCase();
      const emailUsed = await prisma.user.findFirst({
        where: { email: normalized, id: { not: dbUser.id } },
        select: { id: true },
      });
      if (emailUsed) {
        return apiError('Alamat email tersebut sudah digunakan oleh akun lain.', 409);
      }
      targetEmail = normalized;
    } else if (purpose === 'AKTIVASI') {
      if (newEmail) {
        const normalized = newEmail.toLowerCase();
        const emailUsed = await prisma.user.findFirst({
          where: { email: normalized, id: { not: dbUser.id } },
          select: { id: true },
        });
        if (emailUsed) {
          return apiError('Alamat email tersebut sudah digunakan oleh akun lain.', 409);
        }
        targetEmail = normalized;
      }
      if (!targetEmail) {
        return apiError('Alamat email belum diisi. Masukkan email terlebih dahulu.', 400);
      }
    }

    const issued = await issueEmailOtp({
      userId: dbUser.id,
      email: targetEmail!,
      nama: dbUser.nama,
      purpose,
    });

    if (!issued.ok) {
      return apiError(issued.error || 'Gagal mengirim OTP', 429);
    }

    return apiOk(
      {
        sent: true,
        email: targetEmail,
        provider: issued.provider,
        ...(issued.devCode ? { devCode: issued.devCode } : {}),
      },
      { message: `Kode OTP 6 digit telah dikirim ke ${targetEmail}.` }
    );
  } catch (error) {
    return handleApiError(error, 'POST /api/auth/otp/request');
  }
}
