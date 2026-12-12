// src/app/api/auth/register/route.ts
// POST /api/auth/register - Pendaftaran mandiri warga + kirim OTP 6 digit (akun aktif setelah OTP valid)

import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError } from '@/lib/api-response';
import { issueEmailOtp } from '@/lib/otp';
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
    .transform((v) => v.toLowerCase()),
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

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: validated.username, mode: 'insensitive' } },
          { email: { equals: validated.email, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        username: true,
        email: true,
        aktif: true,
        emailVerifiedAt: true,
        nasabahId: true,
      },
    });

    const passwordHash = await bcrypt.hash(validated.password, 12);

    // Jika sudah ada akun yang aktif atau sudah terverifikasi → tolak duplikat
    if (existing && (existing.aktif || existing.emailVerifiedAt)) {
      const sameUsername = existing.username.toLowerCase() === validated.username;
      return apiError(
        sameUsername
          ? 'Username tersebut sudah digunakan. Silakan pilih username lain.'
          : 'Alamat email tersebut sudah terdaftar. Silakan masuk atau gunakan Lupa Kata Sandi.',
        409
      );
    }

    let userId: number;
    let kodeNasabah: string;

    if (
      existing &&
      !existing.aktif &&
      !existing.emailVerifiedAt &&
      existing.email?.toLowerCase() === validated.email &&
      existing.nasabahId
    ) {
      // Lanjutkan pendaftaran yang sebelumnya tertunda sebelum verifikasi OTP
      const updated = await prisma.$transaction(async (tx) => {
        const nasabah = await tx.nasabah.update({
          where: { id: existing.nasabahId! },
          data: {
            nama: validated.nama,
            noHp: validated.noHp || null,
            rt: validated.rt || null,
            rw: validated.rw || null,
          },
          select: { kodeNasabah: true },
        });
        await tx.user.update({
          where: { id: existing.id },
          data: {
            username: validated.username,
            nama: validated.nama,
            password: passwordHash,
          },
        });
        return { userId: existing.id, kodeNasabah: nasabah.kodeNasabah };
      });
      userId = updated.userId;
      kodeNasabah = updated.kodeNasabah;
    } else if (existing) {
      return apiError(
        'Username sedang digunakan oleh pendaftaran tertunda lain. Pilih username lain.',
        409
      );
    } else {
      // Buat Nasabah + User baru dalam status menunggu aktivasi OTP (aktif: false)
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
            aktif: false,
          },
        });

        const user = await tx.user.create({
          data: {
            username: validated.username,
            email: validated.email,
            emailVerifiedAt: null,
            password: passwordHash,
            nama: validated.nama,
            role: 'NASABAH',
            aktif: false,
            nasabahId: nasabah.id,
          },
        });

        return { userId: user.id, kodeNasabah: nasabah.kodeNasabah };
      });

      userId = created.userId;
      kodeNasabah = created.kodeNasabah;
    }

    const issued = await issueEmailOtp({
      userId,
      email: validated.email,
      nama: validated.nama,
      purpose: 'AKTIVASI',
    });

    if (!issued.ok) {
      return apiError(issued.error || 'Gagal mengirim kode OTP verifikasi.', 429);
    }

    return apiOk(
      {
        email: validated.email,
        username: validated.username,
        kodeNasabah,
        provider: issued.provider,
        ...(issued.devCode ? { devCode: issued.devCode } : {}),
      },
      {
        message: `Kode OTP 6 digit telah dikirim ke ${validated.email}. Verifikasi untuk mengaktifkan akun warga Anda.`,
        status: 201,
      }
    );
  } catch (err) {
    return handleApiError(err, 'POST /api/auth/register');
  }
}
