// src/app/api/nasabah/route.ts
// GET  /api/nasabah - Daftar nasabah ber-pagination + pencarian
// POST /api/nasabah - Daftarkan nasabah baru (+ kode anti-duplikat & opsi buat akun portal)

import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePagination } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';
import { generateNextKodeNasabah } from '@/lib/utils';

const SchemaTambahNasabah = z.object({
  nama: z.string().trim().min(3, 'Nama minimal 3 karakter'),
  nik: z.string().trim().max(20).optional().or(z.literal('')),
  noHp: z.string().trim().max(20).optional().or(z.literal('')),
  rt: z.string().trim().max(10).optional().or(z.literal('')),
  rw: z.string().trim().max(10).optional().or(z.literal('')),
  saldoAwal: z.coerce.number().int('Saldo awal harus bilangan bulat').min(0).default(0),
  buatAkun: z.boolean().optional().default(false),
  email: z.string().trim().email('Format email tidak valid').optional().or(z.literal('')),
  passwordAkun: z.string().min(6, 'Kata sandi akun minimal 6 karakter').optional().or(z.literal('')),
});

export async function GET(request: NextRequest) {
  const { error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim() || '';
    const status = searchParams.get('status') || 'aktif';
    const { page, limit, skip } = parsePagination(searchParams, 20, 100);

    const where: Prisma.NasabahWhereInput = {};
    if (status === 'aktif') where.aktif = true;
    else if (status === 'nonaktif') where.aktif = false;

    if (q) {
      where.OR = [
        { nama: { contains: q, mode: 'insensitive' } },
        { kodeNasabah: { contains: q, mode: 'insensitive' } },
        { noHp: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [nasabahList, total] = await Promise.all([
      prisma.nasabah.findMany({
        where,
        orderBy: [{ aktif: 'desc' }, { nama: 'asc' }],
        skip,
        take: limit,
        include: {
          user: { select: { id: true, username: true, email: true, emailVerifiedAt: true, aktif: true } },
        },
      }),
      prisma.nasabah.count({ where }),
    ]);

    return apiOk(nasabahList, {
      pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return handleApiError(err, 'GET /api/nasabah');
  }
}

export async function POST(request: NextRequest) {
  const { error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error) return error;

  try {
    const body = await request.json();
    const validated = SchemaTambahNasabah.parse(body);

    const normalizedEmail = validated.email ? validated.email.toLowerCase() : null;
    if (validated.buatAkun && normalizedEmail) {
      const emailExists = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (emailExists) {
        return apiError('Alamat email tersebut sudah digunakan oleh akun lain.', 409);
      }
    }

    const passwordHash = validated.buatAkun
      ? await bcrypt.hash(validated.passwordAkun || 'warga123', 12)
      : null;

    const created = await prisma.$transaction(async (tx) => {
      // Ambil kode terakhir berdasarkan id terbesar agar tidak pernah bentrok pasca hapus
      const last = await tx.nasabah.findFirst({
        orderBy: { id: 'desc' },
        select: { kodeNasabah: true },
      });
      const kodeNasabah = generateNextKodeNasabah(last?.kodeNasabah);

      const nasabah = await tx.nasabah.create({
        data: {
          kodeNasabah,
          nama: validated.nama,
          nik: validated.nik || null,
          noHp: validated.noHp || null,
          rt: validated.rt || null,
          rw: validated.rw || null,
          saldo: validated.saldoAwal,
          aktif: true,
        },
      });

      let akun: { username: string; email: string | null } | null = null;
      if (validated.buatAkun && passwordHash) {
        const username = kodeNasabah.toLowerCase();
        const u = await tx.user.create({
          data: {
            username,
            email: normalizedEmail,
            password: passwordHash,
            nama: validated.nama,
            role: 'NASABAH',
            aktif: true,
            nasabahId: nasabah.id,
          },
          select: { username: true, email: true },
        });
        akun = u;
      }

      return { nasabah, akun };
    });

    return apiOk(created, {
      message: created.akun
        ? `Warga ${created.nasabah.nama} (${created.nasabah.kodeNasabah}) & akun portal "${created.akun.username}" berhasil didaftarkan.`
        : `Warga ${created.nasabah.nama} (${created.nasabah.kodeNasabah}) berhasil didaftarkan.`,
      status: 201,
    });
  } catch (err) {
    return handleApiError(err, 'POST /api/nasabah');
  }
}
