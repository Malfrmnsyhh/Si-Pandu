// src/app/api/auth/profile/route.ts
// PATCH /api/auth/profile - Perbarui alamat email akun oleh pengguna yang sedang login

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError } from '@/lib/api-response';
import { requireAuth } from '@/lib/rbac';

const SchemaUpdateProfile = z.object({
  email: z
    .string()
    .trim()
    .email('Format alamat email tidak valid')
    .transform((v) => v.toLowerCase())
    .nullable()
    .optional()
    .or(z.literal('')),
});

export async function PATCH(request: NextRequest) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  try {
    const body = await request.json();
    const validated = SchemaUpdateProfile.parse(body);
    const normalizedEmail = validated.email ? validated.email.toLowerCase() : null;

    if (normalizedEmail) {
      const dup = await prisma.user.findFirst({
        where: {
          email: { equals: normalizedEmail, mode: 'insensitive' },
          id: { not: user.id },
        },
        select: { id: true },
      });
      if (dup) {
        return apiError('Alamat email tersebut sudah digunakan oleh akun lain.', 409);
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { email: normalizedEmail },
      select: {
        id: true,
        username: true,
        nama: true,
        email: true,
        role: true,
      },
    });

    return apiOk(updated, {
      message: normalizedEmail
        ? 'Alamat email berhasil diperbarui.'
        : 'Alamat email berhasil dikosongkan.',
    });
  } catch (err) {
    return handleApiError(err, 'PATCH /api/auth/profile');
  }
}
