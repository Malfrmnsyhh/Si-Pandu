// src/app/api/users/route.ts
// GET  /api/users - Daftar akun pengguna internal & warga (khusus ADMIN)
// POST /api/users - Tambah akun PETUGAS / ADMIN baru (khusus ADMIN)

import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { Prisma, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePagination } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';

const SchemaCreateUser = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username minimal 3 karakter')
    .max(32, 'Username maksimal 32 karakter')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh huruf, angka, titik, garis bawah, atau strip'),
  nama: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter'),
  email: z.string().trim().email('Format email tidak valid').optional().or(z.literal('')),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
  role: z.enum(['ADMIN', 'PETUGAS']).default('PETUGAS'),
});

export async function GET(request: NextRequest) {
  const { error } = await requireRole(['ADMIN']);
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim() || '';
    const roleFilter = searchParams.get('role')?.trim() || '';
    const { page, limit, skip } = parsePagination(searchParams, 20, 100);

    const where: Prisma.UserWhereInput = {};
    if (q) {
      where.OR = [
        { username: { contains: q, mode: 'insensitive' } },
        { nama: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (roleFilter === 'ADMIN' || roleFilter === 'PETUGAS' || roleFilter === 'NASABAH') {
      where.role = roleFilter as Role;
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
        select: {
          id: true,
          username: true,
          nama: true,
          email: true,
          emailVerifiedAt: true,
          role: true,
          aktif: true,
          nasabahId: true,
          createdAt: true,
          nasabah: { select: { kodeNasabah: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return apiOk(users, {
      pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return handleApiError(err, 'GET /api/users');
  }
}

export async function POST(request: NextRequest) {
  const { error } = await requireRole(['ADMIN']);
  if (error) return error;

  try {
    const body = await request.json();
    const validated = SchemaCreateUser.parse(body);

    const normalizedUsername = validated.username.toLowerCase();
    const normalizedEmail = validated.email ? validated.email.toLowerCase() : null;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: normalizedUsername, mode: 'insensitive' } },
          ...(normalizedEmail ? [{ email: { equals: normalizedEmail, mode: 'insensitive' as const } }] : []),
        ],
      },
      select: { username: true, email: true },
    });

    if (existing) {
      return apiError(
        existing.username.toLowerCase() === normalizedUsername
          ? 'Username sudah digunakan.'
          : 'Alamat email sudah terdaftar pada akun lain.',
        409
      );
    }

    const passwordHash = await bcrypt.hash(validated.password, 12);

    const created = await prisma.user.create({
      data: {
        username: normalizedUsername,
        nama: validated.nama,
        email: normalizedEmail,
        password: passwordHash,
        role: validated.role,
        aktif: true,
      },
      select: {
        id: true,
        username: true,
        nama: true,
        email: true,
        emailVerifiedAt: true,
        role: true,
        aktif: true,
        createdAt: true,
      },
    });

    return apiOk(created, {
      message: `Akun ${created.role} "${created.nama}" berhasil dibuat.`,
      status: 201,
    });
  } catch (err) {
    return handleApiError(err, 'POST /api/users');
  }
}
