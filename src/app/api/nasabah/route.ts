// src/app/api/nasabah/route.ts
// GET  /api/nasabah - Daftar semua nasabah
// POST /api/nasabah - Daftarkan nasabah baru

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { generateKodeNasabah } from '@/lib/utils';
import { z } from 'zod';

const SchemaTambahNasabah = z.object({
  nama: z.string().min(3, 'Nama minimal 3 karakter'),
  nik: z.string().optional(),
  noHp: z.string().optional(),
  rt: z.string().optional(),
  rw: z.string().optional(),
  saldoAwal: z.coerce.number().min(0).default(0),
});

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');

  const where: Prisma.NasabahWhereInput = q
    ? {
        OR: [
          { nama: { contains: q, mode: 'insensitive' } },
          { kodeNasabah: { contains: q, mode: 'insensitive' } },
          { noHp: { contains: q, mode: 'insensitive' } },
        ],
      }
    : {};

  const [nasabahList, total] = await Promise.all([
    prisma.nasabah.findMany({
      where,
      orderBy: { nama: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.nasabah.count({ where }),
  ]);

  return NextResponse.json({
    data: nasabahList,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const validated = SchemaTambahNasabah.parse(body);

    const totalNasabah = await prisma.nasabah.count();
    const kodeNasabah = generateKodeNasabah(totalNasabah);

    const nasabah = await prisma.nasabah.create({
      data: {
        kodeNasabah,
        nama: validated.nama,
        nik: validated.nik,
        noHp: validated.noHp,
        rt: validated.rt,
        rw: validated.rw,
        saldo: validated.saldoAwal,
      },
    });

    return NextResponse.json({ success: true, data: nasabah }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
