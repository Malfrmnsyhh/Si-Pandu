// src/app/api/setor/route.ts
// GET  /api/setor - Riwayat semua setoran sampah
// POST /api/setor - Input setoran sampah baru (multi-item)

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateKodeTrx } from '@/lib/utils';
import { z } from 'zod';

const SchemaItemSetor = z.object({
  kategoriId: z.number().int().positive(),
  berat: z.number().positive('Berat harus lebih dari 0'),
});

const SchemaSetor = z.object({
  nasabahId: z.number().int().positive('Pilih nasabah terlebih dahulu'),
  metode: z.enum(['tabungan', 'tunai']),
  items: z.array(SchemaItemSetor).min(1, 'Minimal 1 jenis sampah harus diisi'),
});

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') || '';
  const tanggal = searchParams.get('tanggal') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '15');

  const where: Record<string, unknown> = {};

  if (q) {
    where.OR = [
      { kodeTrx: { contains: q, mode: 'insensitive' } },
      { nasabah: { nama: { contains: q, mode: 'insensitive' } } },
      { kategori: { nama: { contains: q, mode: 'insensitive' } } },
    ];
  }

  if (tanggal) {
    const tgl = new Date(tanggal);
    const nextDay = new Date(tgl);
    nextDay.setDate(nextDay.getDate() + 1);
    where.tanggal = { gte: tgl, lt: nextDay };
  }

  const [transaksiList, total] = await Promise.all([
    prisma.transaksiSampah.findMany({
      where,
      orderBy: { tanggal: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        nasabah: { select: { nama: true, kodeNasabah: true, rt: true, rw: true } },
        kategori: { select: { nama: true, satuan: true, kategori: true } },
      },
    }),
    prisma.transaksiSampah.count({ where }),
  ]);

  return NextResponse.json({
    data: transaksiList,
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
    const validated = SchemaSetor.parse(body);

    // Validasi nasabah & ambil semua kategori sekaligus
    const [nasabah, kategoriList] = await Promise.all([
      prisma.nasabah.findUnique({ where: { id: validated.nasabahId } }),
      prisma.kategoriSampah.findMany({
        where: { id: { in: validated.items.map((i) => i.kategoriId) } },
      }),
    ]);

    if (!nasabah) return NextResponse.json({ error: 'Nasabah tidak ditemukan' }, { status: 404 });

    const kategoriMap = new Map(kategoriList.map((k) => [k.id, k]));

    // Hitung total per item
    let grandTotalRupiah = 0;
    let grandTotalBerat = 0;
    const transaksiData = validated.items.map((item) => {
      const kategori = kategoriMap.get(item.kategoriId);
      if (!kategori) throw new Error(`Kategori ID ${item.kategoriId} tidak ditemukan`);
      const totalRupiah = Math.round(kategori.harga * item.berat);
      grandTotalRupiah += totalRupiah;
      grandTotalBerat += item.berat;
      return {
        kodeTrx: generateKodeTrx(),
        nasabahId: nasabah.id,
        kategoriId: item.kategoriId,
        berat: item.berat,
        hargaSatuan: kategori.harga,
        totalRupiah,
        metode: validated.metode,
      };
    });

    // DB Transaction: Simpan semua transaksi + update saldo nasabah secara atomik
    const result = await prisma.$transaction(async (tx) => {
      // 1. Simpan semua baris transaksi
      const created = await tx.transaksiSampah.createMany({ data: transaksiData });

      // 2. Update akumulasi sampah warga
      await tx.nasabah.update({
        where: { id: nasabah.id },
        data: { totalSampah: { increment: grandTotalBerat } },
      });

      // 3. Jika metode tabungan → tambah saldo
      if (validated.metode === 'tabungan') {
        await tx.nasabah.update({
          where: { id: nasabah.id },
          data: { saldo: { increment: grandTotalRupiah } },
        });
      }

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        message: `${result.count} transaksi sampah berhasil disimpan. Total: Rp ${grandTotalRupiah.toLocaleString('id-ID')}`,
        data: { totalBerat: grandTotalBerat, totalRupiah: grandTotalRupiah, jumlahItem: result.count },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    console.error('[POST /api/setor]', error);
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 });
  }
}
