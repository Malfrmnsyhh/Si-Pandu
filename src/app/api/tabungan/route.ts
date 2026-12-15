// src/app/api/tabungan/route.ts
// GET  /api/tabungan - Riwayat penarikan saldo ber-pagination + ringkasan
// POST /api/tabungan - Penarikan saldo atomik (anti race condition / double withdrawal)

import { NextRequest } from 'next/server';
import { Prisma, StatusTransaksi } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePagination } from '@/lib/api-response';
import { ensureActivePeriode } from '@/lib/periode';
import { requireRole } from '@/lib/rbac';
import { generateKodeTransaksi, parseWibDateRange } from '@/lib/utils';

const SchemaTarik = z.object({
  nasabahId: z.coerce.number().int().positive('Pilih nasabah terlebih dahulu'),
  nominal: z.coerce.number().int('Nominal harus bilangan bulat').positive('Nominal harus lebih dari Rp 0'),
  catatan: z.string().trim().max(250).optional().or(z.literal('')),
});

export async function GET(request: NextRequest) {
  const { error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim() || '';
    const statusParam = searchParams.get('status') || '';
    const periodeParam = searchParams.get('periodeId') || '';
    const range = parseWibDateRange(searchParams.get('from'), searchParams.get('to'));
    const { page, limit, skip } = parsePagination(searchParams, 15, 100);

    const where: Prisma.PenarikanWhereInput = {};
    if (periodeParam && periodeParam !== 'all') {
      const pId = Number.parseInt(periodeParam, 10);
      if (Number.isSafeInteger(pId) && pId > 0) {
        where.periodeId = pId;
      }
    }
    if (q) {
      where.OR = [
        { kodePenarikan: { contains: q, mode: 'insensitive' } },
        { nasabah: { nama: { contains: q, mode: 'insensitive' } } },
        { nasabah: { kodeNasabah: { contains: q, mode: 'insensitive' } } },
      ];
    }
    if (statusParam === 'AKTIF' || statusParam === 'DIBATALKAN') {
      where.status = statusParam as StatusTransaksi;
    }
    if (range) where.tanggal = range;

    const [penarikanList, total, ringkasanSaldo, ringkasanTarik] = await Promise.all([
      prisma.penarikan.findMany({
        where,
        orderBy: { tanggal: 'desc' },
        skip,
        take: limit,
        include: {
          nasabah: { select: { id: true, nama: true, kodeNasabah: true } },
          petugas: { select: { nama: true } },
          dibatalkanOleh: { select: { nama: true } },
        },
      }),
      prisma.penarikan.count({ where }),
      prisma.nasabah.aggregate({ _sum: { saldo: true }, where: { aktif: true } }),
      prisma.penarikan.aggregate({ _sum: { nominal: true }, where: { status: 'AKTIF' } }),
    ]);

    return apiOk(
      {
        items: penarikanList,
        totalSaldoWarga: ringkasanSaldo._sum.saldo ?? 0,
        totalPenarikanAktif: ringkasanTarik._sum.nominal ?? 0,
      },
      {
        pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
      }
    );
  } catch (err) {
    return handleApiError(err, 'GET /api/tabungan');
  }
}

export async function POST(request: NextRequest) {
  const { user, error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error || !user) return error!;

  try {
    const body = await request.json();
    const validated = SchemaTarik.parse(body);

    const kodePenarikan = generateKodeTransaksi('WDR');

    const result = await prisma.$transaction(async (tx) => {
      const nasabah = await tx.nasabah.findUnique({
        where: { id: validated.nasabahId },
        select: { id: true, nama: true, saldo: true, aktif: true },
      });

      if (!nasabah || !nasabah.aktif) {
        return { kind: 'NOT_FOUND' as const };
      }

      // Operasi kondisional atomik: saldo >= nominal dicek dan dikurangi di 1 statement SQL
      const updated = await tx.nasabah.updateMany({
        where: { id: nasabah.id, saldo: { gte: validated.nominal } },
        data: { saldo: { decrement: validated.nominal } },
      });

      if (updated.count === 0) {
        return { kind: 'INSUFFICIENT' as const, available: nasabah.saldo };
      }

      const activePeriode = await ensureActivePeriode(tx);

      const penarikan = await tx.penarikan.create({
        data: {
          kodePenarikan,
          nasabahId: nasabah.id,
          petugasId: user.id,
          periodeId: activePeriode.id,
          nominal: validated.nominal,
          catatan: validated.catatan || null,
          status: 'AKTIF',
        },
        include: {
          nasabah: { select: { nama: true, kodeNasabah: true, saldo: true } },
          petugas: { select: { nama: true } },
        },
      });

      return { kind: 'OK' as const, penarikan, nama: nasabah.nama };
    });

    if (result.kind === 'NOT_FOUND') {
      return apiError('Nasabah tidak ditemukan atau berstatus nonaktif.', 404);
    }
    if (result.kind === 'INSUFFICIENT') {
      return apiError(
        `Saldo tidak mencukupi. Saldo tersedia: Rp ${result.available.toLocaleString('id-ID')}.`,
        422
      );
    }

    return apiOk(result.penarikan, {
      message: `Penarikan Rp ${validated.nominal.toLocaleString('id-ID')} untuk ${result.nama} berhasil dicatat.`,
      status: 201,
    });
  } catch (err) {
    return handleApiError(err, 'POST /api/tabungan');
  }
}
