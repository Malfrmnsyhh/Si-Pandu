// src/app/api/katalog/route.ts
// GET /api/katalog - Semua jenis sampah + harga

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') || '';
  const kategori = searchParams.get('kategori') || '';

  const where: Record<string, unknown> = { aktif: true };
  if (q) where.OR = [{ nama: { contains: q, mode: 'insensitive' } }, { kategori: { contains: q, mode: 'insensitive' } }];
  if (kategori) where.kategori = { contains: kategori, mode: 'insensitive' };

  const katalog = await prisma.kategoriSampah.findMany({
    where,
    orderBy: [{ kategori: 'asc' }, { nama: 'asc' }],
  });

  // Kelompokkan berdasarkan kategori
  const grouped = katalog.reduce<Record<string, typeof katalog>>((acc, item) => {
    if (!acc[item.kategori]) acc[item.kategori] = [];
    acc[item.kategori].push(item);
    return acc;
  }, {});

  return NextResponse.json({ data: katalog, grouped, total: katalog.length });
}

const SchemaUbahHarga = z.object({
  harga: z.number().int().positive('Harga harus lebih dari 0'),
});

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const id = parseInt(searchParams.get('id') || '');
    if (isNaN(id)) return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });

    const body = await request.json();
    const { harga } = SchemaUbahHarga.parse(body);

    const updated = await prisma.kategoriSampah.update({
      where: { id },
      data: { harga },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
