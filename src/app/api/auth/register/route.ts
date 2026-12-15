// src/app/api/auth/register/route.ts
// POST /api/auth/register - Pendaftaran mandiri warga (akun langsung aktif)

import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError } from '@/lib/api-response';
import { checkRateLimit } from '@/lib/rate-limit';
import { generateNextKodeNasabah } from '@/lib/utils';

const SchemaRegister = z.object({
  nama: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter').max(100),
  username: z
    .string()
    .trim()
    .min(3, 'Username minimal 3 karakter')
    .max(32, 'Username maksimal 32 karakter')
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau strip'
    )
    .transform((v) => v.toLowerCase()),
  email: z
    .string()
    .trim()
    .email('Format alamat email tidak valid')
    .transform((v) => v.toLowerCase())
    .optional()
    .or(z.literal('')),
  noHp: z.string().trim().max(20).optional().or(z.literal('')),
  rt: z.string().trim().max(10).optional().or(z.literal('')),
  rw: z.string().trim().max(10).optional().or(z.literal('')),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter').max(100),
});

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const limit = checkRateLimit(`register:${ip}`, 8, 15 * 60 * 1000);
    if (!limit.allowed) {
      return apiError(
        `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${limit.retryAfterSeconds} detik.`,
        429
      );
    }

    const body = await request.json();
    const validated = SchemaRegister.parse(body);
    const normalizedEmail = validated.email ? validated.email.toLowerCase() : null;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: validated.username, mode: 'insensitive' } },
          ...(normalizedEmail
            ? [{ email: { equals: normalizedEmail, mode: 'insensitive' as const } }]
            : []),
        ],
      },
      select: {
        id: true,
        username: true,
        email: true,
      },
    });

    if (existing) {
      const sameUsername = existing.username.toLowerCase() === validated.username;
      return apiError(
        sameUsername
          ? 'Username tersebut sudah digunakan. Silakan pilih username lain.'
          : 'Alamat email tersebut sudah terdaftar pada akun lain.',
        409
      );
    }

    const passwordHash = await bcrypt.hash(validated.password, 12);

    const created = await prisma.$transaction(async (tx) => {
      const last = await tx.nasabah.findFirst({
        orderBy: { id: 'desc' },
        select: { kodeNasabah: true },
      });
      const nextKode = generateNextKodeNasabah(last?.kodeNasabah);

      const nasabah = await tx.nasabah.create({
        data: {
          kodeNasabah: nextKode,
          nama: validated.nama,
          noHp: validated.noHp || null,
          rt: validated.rt || null,
          rw: validated.rw || null,
          saldo: 0,
          totalSampahKg: 0,
          totalSampahUnit: 0,
          aktif: true,
        },
      });

      const user = await tx.user.create({
        data: {
          username: validated.username,
          email: normalizedEmail,
          password: passwordHash,
          nama: validated.nama,
          role: 'NASABAH',
          aktif: true,
          nasabahId: nasabah.id,
        },
      });

      return { userId: user.id, kodeNasabah: nasabah.kodeNasabah };
    });

    return apiOk(
      {
        username: validated.username,
        email: normalizedEmail,
        kodeNasabah: created.kodeNasabah,
      },
      {
        message: `Pendaftaran berhasil! Akun warga (${created.kodeNasabah}) langsung aktif.`,
        status: 201,
      }
    );
  } catch (err) {
    return handleApiError(err, 'POST /api/auth/register');
  }
}
