// src/app/api/auth/change-password/route.ts
// PATCH /api/auth/change-password - Ganti kata sandi oleh pengguna yang sedang login

import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError } from '@/lib/api-response';
import { requireAuth } from '@/lib/rbac';

const SchemaChangePassword = z.object({
  currentPassword: z.string().min(1, 'Kata sandi saat ini wajib diisi'),
  newPassword: z.string().min(6, 'Kata sandi baru minimal 6 karakter'),
});

export async function PATCH(request: NextRequest) {
  const { user, error } = await requireAuth();
  if (error || !user) return error!;

  try {
    const body = await request.json();
    const { currentPassword, newPassword } = SchemaChangePassword.parse(body);

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, password: true },
    });
    if (!dbUser) {
      return apiError('Akun tidak ditemukan.', 404);
    }

    const matched = await bcrypt.compare(currentPassword, dbUser.password);
    if (!matched) {
      return apiError('Kata sandi saat ini tidak sesuai.', 400);
    }

    const nextHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: nextHash },
    });

    return apiOk({ updated: true }, { message: 'Kata sandi berhasil diperbarui.' });
  } catch (err) {
    return handleApiError(err, 'PATCH /api/auth/change-password');
  }
}
