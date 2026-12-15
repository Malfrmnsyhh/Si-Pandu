// src/app/api/katalog/route.ts
// GET  /api/katalog - Daftar jenis sampah + filter kategori/pencarian/status
// POST /api/katalog - Tambah jenis sampah baru (khusus ADMIN)

import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiOk, handleApiError } from '@/lib/api-response';
import { requireAuth, requireRole } from '@/lib/rbac';

const SchemaTambahKatalog = z.object({
  kode: z
    .string()
    .trim()
    .min(2, 'Kode minimal 2 karakter')
    .max(20, 'Kode maksimal 20 karakter')
    .transform((v) => v.toUpperCase()),
  kategori: z.string().trim().min(2, 'Kategori wajib diisi').transform((v) => v.toUpperCase()),
  nama: z.string().trim().min(2, 'Nama jenis sampah minimal 2 karakter'),
  hargaBeli: z.coerce.number().int().positive('Harga beli harus lebih dari Rp 0'),
  hargaJualEst: z.coerce.number().int().min(0).optional(),
  satuan: z.enum(['kg', 'buah']).default('kg'),
  deskripsi: z.string().trim().max(500).optional().or(z.literal('')),
});

export async function GET(request: NextRequest) {
  const { error } = await requireAuth();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim() || '';
    const kategori = searchParams.get('kategori')?.trim() || '';
    const includeInactive = searchParams.get('semua') === '1';

    const where: Prisma.KategoriSampahWhereInput = {};
    if (!includeInactive) where.aktif = true;
    if (q) {
      where.OR = [
        { nama: { contains: q, mode: 'insensitive' } },
        { kode: { contains: q, mode: 'insensitive' } },
        { kategori: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (kategori) {
      where.kategori = { equals: kategori, mode: 'insensitive' };
    }

    const katalog = await prisma.kategoriSampah.findMany({
      where,
      orderBy: [{ aktif: 'desc' }, { kategori: 'asc' }, { nama: 'asc' }],
    });

    return apiOk(katalog);
  } catch (err) {
    return handleApiError(err, 'GET /api/katalog');
  }
}

export async function POST(request: NextRequest) {
  const { error } = await requireRole(['ADMIN']);
  if (error) return error;

  try {
    const body = await request.json();
    const validated = SchemaTambahKatalog.parse(body);

    const created = await prisma.kategoriSampah.create({
      data: {
        kode: validated.kode,
        kategori: validated.kategori,
        nama: validated.nama,
        hargaBeli: validated.hargaBeli,
        hargaJualEst: validated.hargaJualEst ?? validated.hargaBeli,
        satuan: validated.satuan,
        deskripsi: validated.deskripsi || null,
        aktif: true,
      },
    });

    return apiOk(created, {
      message: `Jenis sampah "${created.nama}" (${created.kode}) berhasil ditambahkan.`,
      status: 201,
    });
  } catch (err) {
    return handleApiError(err, 'POST /api/katalog');
  }
}
