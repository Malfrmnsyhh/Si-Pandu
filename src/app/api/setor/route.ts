// src/app/api/setor/route.ts
// GET  /api/setor - Riwayat nota setoran ber-pagination & filter
// POST /api/setor - Input 1 Nota Setoran multi-item atomik (pisah kg vs buah + stok + audit)

import { NextRequest } from 'next/server';
import { MetodeSetor, Prisma, StatusTransaksi } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePagination } from '@/lib/api-response';
import { ensureActivePeriode } from '@/lib/periode';
import { requireRole } from '@/lib/rbac';
import {
  generateKodeTransaksi,
  hitungSubtotalRupiah,
  isSatuanKg,
  parseWibDateRange,
} from '@/lib/utils';

const SchemaItemSetor = z.object({
  kategoriId: z.coerce.number().int().positive('Pilih jenis sampah'),
  jumlah: z.coerce.number().positive('Berat/jumlah harus lebih dari 0'),
});

const SchemaSetor = z.object({
  nasabahId: z.coerce.number().int().positive('Pilih warga/nasabah terlebih dahulu'),
  metode: z.enum(['TABUNGAN', 'TUNAI']),
  items: z.array(SchemaItemSetor).min(1, 'Minimal 1 jenis sampah harus diisi'),
});

export async function GET(request: NextRequest) {
  const { error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim() || '';
    const from = searchParams.get('from') || searchParams.get('tanggal');
    const to = searchParams.get('to') || searchParams.get('tanggal');
    const statusParam = searchParams.get('status') || '';
    const periodeParam = searchParams.get('periodeId') || '';
    const { page, limit, skip } = parsePagination(searchParams, 15, 100);

    const where: Prisma.SetoranWhereInput = {};
    if (periodeParam && periodeParam !== 'all') {
      const pId = Number.parseInt(periodeParam, 10);
      if (Number.isSafeInteger(pId) && pId > 0) {
        where.periodeId = pId;
      }
    }
    if (q) {
      where.OR = [
        { kodeNota: { contains: q, mode: 'insensitive' } },
        { nasabah: { nama: { contains: q, mode: 'insensitive' } } },
        { nasabah: { kodeNasabah: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const range = parseWibDateRange(from, to);
    if (range) where.tanggal = range;

    if (statusParam === 'AKTIF' || statusParam === 'DIBATALKAN') {
      where.status = statusParam as StatusTransaksi;
    }

    const [setoranList, total] = await Promise.all([
      prisma.setoran.findMany({
        where,
        orderBy: { tanggal: 'desc' },
        skip,
        take: limit,
        include: {
          nasabah: { select: { id: true, nama: true, kodeNasabah: true, rt: true, rw: true } },
          petugas: { select: { id: true, nama: true } },
          dibatalkanOleh: { select: { nama: true } },
          items: {
            include: { kategori: { select: { id: true, kode: true, nama: true, kategori: true } } },
          },
        },
      }),
      prisma.setoran.count({ where }),
    ]);

    return apiOk(setoranList, {
      pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return handleApiError(err, 'GET /api/setor');
  }
}

export async function POST(request: NextRequest) {
  const { user, error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error || !user) return error!;

  try {
    const body = await request.json();
    const validated = SchemaSetor.parse(body);

    const uniqueKategoriIds = Array.from(new Set(validated.items.map((i) => i.kategoriId)));

    const [nasabah, kategoriList] = await Promise.all([
      prisma.nasabah.findUnique({ where: { id: validated.nasabahId } }),
      prisma.kategoriSampah.findMany({
        where: { id: { in: uniqueKategoriIds }, aktif: true },
      }),
    ]);

    if (!nasabah || !nasabah.aktif) {
      return apiError('Nasabah tidak ditemukan atau berstatus nonaktif.', 404);
    }

    const kategoriMap = new Map(kategoriList.map((k) => [k.id, k]));

    let totalKg = 0;
    let totalUnit = 0;
    let totalRupiah = 0;
    const stockIncrements = new Map<number, number>();

    const itemPayload = validated.items.map((item) => {
      const kat = kategoriMap.get(item.kategoriId);
      if (!kat) {
        throw new Error(`KATEGORI_INVALID:${item.kategoriId}`);
      }
      const subtotalRupiah = hitungSubtotalRupiah(item.jumlah, kat.hargaBeli);
      totalRupiah += subtotalRupiah;

      if (isSatuanKg(kat.satuan)) {
        totalKg += item.jumlah;
      } else {
        totalUnit += item.jumlah;
      }

      stockIncrements.set(kat.id, (stockIncrements.get(kat.id) ?? 0) + item.jumlah);

      return {
        kategoriId: kat.id,
        jumlah: item.jumlah,
        satuan: kat.satuan,
        hargaSatuan: kat.hargaBeli,
        subtotalRupiah,
      };
    });

    const kodeNota = generateKodeTransaksi('STR');

    const created = await prisma.$transaction(async (tx) => {
      const activePeriode = await ensureActivePeriode(tx);

      const setoran = await tx.setoran.create({
        data: {
          kodeNota,
          nasabahId: nasabah.id,
          petugasId: user.id,
          periodeId: activePeriode.id,
          metode: validated.metode as MetodeSetor,
          totalKg: Number(totalKg.toFixed(3)),
          totalUnit: Number(totalUnit.toFixed(3)),
          totalRupiah,
          status: 'AKTIF',
          items: {
            create: itemPayload,
          },
        },
        include: {
          nasabah: { select: { nama: true, kodeNasabah: true, rt: true, rw: true } },
          petugas: { select: { nama: true } },
          items: { include: { kategori: { select: { nama: true, kode: true } } } },
        },
      });

      // Update akumulasi sampah (kg & unit terpisah) + saldo dalam 1 operasi
      await tx.nasabah.update({
        where: { id: nasabah.id },
        data: {
          ...(totalKg > 0 ? { totalSampahKg: { increment: totalKg } } : {}),
          ...(totalUnit > 0 ? { totalSampahUnit: { increment: totalUnit } } : {}),
          ...(validated.metode === 'TABUNGAN' ? { saldo: { increment: totalRupiah } } : {}),
        },
      });

      // Tambah stok gudang per jenis sampah
      for (const [kategoriId, qty] of stockIncrements.entries()) {
        await tx.kategoriSampah.update({
          where: { id: kategoriId },
          data: { stokTersedia: { increment: qty } },
        });
      }

      return setoran;
    });

    return apiOk(created, {
      message: `Nota ${created.kodeNota} berhasil disimpan (${itemPayload.length} item, Total Rp ${totalRupiah.toLocaleString('id-ID')}).`,
      status: 201,
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('KATEGORI_INVALID:')) {
      return apiError('Salah satu jenis sampah tidak ditemukan atau sudah dinonaktifkan.', 400);
    }
    return handleApiError(err, 'POST /api/setor');
  }
}
