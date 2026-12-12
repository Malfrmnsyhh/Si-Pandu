// src/app/api/users/[id]/route.ts
// PATCH /api/users/[id] - Ubah nama, email, role, status aktif, atau reset password petugas (khusus ADMIN)

import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePositiveIntId } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';

const SchemaUpdateUser = z.object({
  nama: z.string().trim().min(3, 'Nama minimal 3 karakter').optional(),
  email: z.string().trim().email('Format email tidak valid').nullable().optional().or(z.literal('')),
  role: z.enum(['ADMIN', 'PETUGAS']).optional(),
  aktif: z.boolean().optional(),
  resetPassword: z.string().min(6, 'Kata sandi baru minimal 6 karakter').optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user: currentUser, error } = await requireRole(['ADMIN']);
  if (error || !currentUser) return error!;

  const { id: rawId } = await params;
  const id = parsePositiveIntId(rawId);
  if (!id) return apiError('ID pengguna tidak valid.', 400);

  try {
    const body = await request.json();
    const validated = SchemaUpdateUser.parse(body);

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return apiError('Pengguna tidak ditemukan.', 404);

    // Jangan biarkan admin menonaktifkan atau menurunkan role dirinya sendiri
    if (target.id === currentUser.id) {
      if (validated.aktif === false) {
        return apiError('Anda tidak dapat menonaktifkan akun Anda sendiri.', 400);
      }
      if (validated.role && validated.role !== 'ADMIN') {
        return apiError('Anda tidak dapat menurunkan role akun Anda sendiri.', 400);
      }
    }

    const updateData: Record<string, unknown> = {};
    if (validated.nama !== undefined) updateData.nama = validated.nama;
    if (validated.aktif !== undefined) updateData.aktif = validated.aktif;
    if (validated.role !== undefined && target.role !== 'NASABAH') {
      updateData.role = validated.role;
    }

    if (validated.email !== undefined) {
      const normalized = validated.email ? validated.email.toLowerCase() : null;
      if (normalized && normalized !== target.email) {
        const dup = await prisma.user.findFirst({
          where: { email: normalized, id: { not: id } },
          select: { id: true },
        });
        if (dup) return apiError('Alamat email sudah digunakan akun lain.', 409);
        updateData.email = normalized;
        updateData.emailVerifiedAt = null;
      } else if (!normalized) {
        updateData.email = null;
        updateData.emailVerifiedAt = null;
      }
    }

    if (validated.resetPassword) {
      updateData.password = await bcrypt.hash(validated.resetPassword, 12);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        username: true,
        nama: true,
        email: true,
        emailVerifiedAt: true,
        role: true,
        aktif: true,
      },
    });

    return apiOk(updated, { message: 'Data pengguna berhasil diperbarui.' });
  } catch (err) {
    return handleApiError(err, 'PATCH /api/users/[id]');
  }
}
