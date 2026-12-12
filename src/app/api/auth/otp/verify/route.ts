// src/app/api/auth/otp/verify/route.ts
// POST /api/auth/otp/verify - Verifikasi kode OTP 6 digit untuk AKTIVASI atau UBAH_EMAIL

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError } from '@/lib/api-response';
import { requireAuth } from '@/lib/rbac';
import { verifyEmailOtp } from '@/lib/otp';

const SchemaVerifyOtp = z.object({
  purpose: z.enum(['AKTIVASI', 'UBAH_EMAIL']),
  code: z.string().trim().regex(/^\d{6}$/, 'Kode OTP harus berupa 6 digit angka'),
});

export async function POST(request: NextRequest) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  try {
    const body = await request.json();
    const { purpose, code } = SchemaVerifyOtp.parse(body);

    const verified = await verifyEmailOtp({
      userId: user.id,
      code,
      purpose,
      consume: true,
    });

    if (!verified.valid || !verified.email) {
      return apiError(verified.error || 'Kode OTP tidak valid.', 400);
    }

    const now = new Date();
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        email: verified.email,
        emailVerifiedAt: now,
      },
      select: {
        id: true,
        username: true,
        nama: true,
        email: true,
        emailVerifiedAt: true,
      },
    });

    return apiOk(updated, {
      message:
        purpose === 'UBAH_EMAIL'
          ? 'Alamat email berhasil diperbarui dan diverifikasi.'
          : 'Email akun Anda berhasil diverifikasi.',
    });
  } catch (err) {
    return handleApiError(err, 'POST /api/auth/otp/verify');
  }
}
