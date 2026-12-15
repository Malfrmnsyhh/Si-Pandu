// src/app/api/penjualan/route.ts
// GET  /api/penjualan - Riwayat penjualan ke pengepul/BSI & stok gudang tersedia
// POST /api/penjualan - Catat penjualan ke pengepul/BSI + potong stok gudang atomik (khusus ADMIN)

import { NextRequest } from 'next/server';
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

const SchemaItemJual = z.object({
  kategoriId: z.coerce.number().int().positive(),
  jumlah: z.coerce.number().positive('Jumlah terjual harus lebih dari 0'),
  hargaJual: z.coerce.number().int().positive('Harga jual pengepul harus lebih dari Rp 0'),
});

const SchemaPenjualan = z.object({
  namaPengepul: z.string().trim().min(2, 'Nama pengepul / BSI wajib diisi').max(120),
  catatan: z.string().trim().max(300).optional().or(z.literal('')),
  items: z.array(SchemaItemJual).min(1, 'Minimal 1 jenis sampah harus dipilih'),
});

export async function GET(request: NextRequest) {
  const { error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const periodeParam = searchParams.get('periodeId') || '';
    const range = parseWibDateRange(searchParams.get('from'), searchParams.get('to'));
    const { page, limit, skip } = parsePagination(searchParams, 15, 100);

    const parsedPeriodeId =
      periodeParam && periodeParam !== 'all' ? Number.parseInt(periodeParam, 10) : NaN;
    const where = {
      ...(range ? { tanggal: range } : {}),
      ...(Number.isSafeInteger(parsedPeriodeId) && parsedPeriodeId > 0
        ? { periodeId: parsedPeriodeId }
        : {}),
    };

    const [penjualanList, total, stokTersedia] = await Promise.all([
      prisma.penjualanPengepul.findMany({
        where,
        orderBy: { tanggal: 'desc' },
        skip,
        take: limit,
        include: {
          petugas: { select: { nama: true } },
          items: { include: { kategori: { select: { kode: true, nama: true, kategori: true } } } },
        },
      }),
      prisma.penjualanPengepul.count({ where }),
      prisma.kategoriSampah.findMany({
        where: { stokTersedia: { gt: 0 } },
        orderBy: [{ stokTersedia: 'desc' }, { nama: 'asc' }],
        select: {
          id: true,
          kode: true,
          kategori: true,
          nama: true,
          hargaBeli: true,
          hargaJualEst: true,
          satuan: true,
          stokTersedia: true,
        },
      }),
    ]);

    return apiOk(
      { items: penjualanList, stokTersedia },
      {
        pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
      }
    );
  } catch (err) {
    return handleApiError(err, 'GET /api/penjualan');
  }
}

export async function POST(request: NextRequest) {
  const { user, error } = await requireRole(['ADMIN']);
  if (error || !user) return error!;

  try {
    const body = await request.json();
    const validated = SchemaPenjualan.parse(body);

    const uniqueIds = Array.from(new Set(validated.items.map((i) => i.kategoriId)));
    const kategoriList = await prisma.kategoriSampah.findMany({
      where: { id: { in: uniqueIds } },
    });
    const katMap = new Map(kategoriList.map((k) => [k.id, k]));

    // Agregasi kebutuhan stok per kategori jika user memasukkan kategori sama di 2 baris
    const qtyByKat = new Map<number, number>();
    let totalKg = 0;
    let totalUnit = 0;
    let totalPendapatan = 0;

    const itemPayload = validated.items.map((item) => {
      const kat = katMap.get(item.kategoriId);
      if (!kat) throw new Error(`KAT_NOT_FOUND:${item.kategoriId}`);

      const subtotalRupiah = hitungSubtotalRupiah(item.jumlah, item.hargaJual);
      totalPendapatan += subtotalRupiah;

      if (isSatuanKg(kat.satuan)) totalKg += item.jumlah;
      else totalUnit += item.jumlah;

      qtyByKat.set(kat.id, (qtyByKat.get(kat.id) ?? 0) + item.jumlah);

      return {
        kategoriId: kat.id,
        jumlah: item.jumlah,
        satuan: kat.satuan,
        hargaJual: item.hargaJual,
        subtotalRupiah,
      };
    });

    const kodePenjualan = generateKodeTransaksi('JUAL');

    const created = await prisma.$transaction(async (tx) => {
      // Potong stok secara atomik dengan guard stokTersedia >= qty
      for (const [katId, qty] of qtyByKat.entries()) {
        const dec = await tx.kategoriSampah.updateMany({
          where: { id: katId, stokTersedia: { gte: qty } },
          data: { stokTersedia: { decrement: qty } },
        });
        if (dec.count === 0) {
          const k = katMap.get(katId);
          throw new Error(
            `STOK_TIDAK_CUKUP:${k?.nama ?? katId} (stok tersedia: ${k?.stokTersedia ?? 0} ${k?.satuan ?? ''})`
          );
        }
      }

      const activePeriode = await ensureActivePeriode(tx);

      return tx.penjualanPengepul.create({
        data: {
          kodePenjualan,
          namaPengepul: validated.namaPengepul,
          petugasId: user.id,
          periodeId: activePeriode.id,
          totalKg: Number(totalKg.toFixed(3)),
          totalUnit: Number(totalUnit.toFixed(3)),
          totalPendapatan,
          catatan: validated.catatan || null,
          items: { create: itemPayload },
        },
        include: {
          petugas: { select: { nama: true } },
          items: { include: { kategori: { select: { nama: true, kode: true } } } },
        },
      });
    });

    return apiOk(created, {
      message: `Penjualan ${created.kodePenjualan} ke ${created.namaPengepul} berhasil dicatat (Kas Masuk Rp ${totalPendapatan.toLocaleString('id-ID')}).`,
      status: 201,
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('KAT_NOT_FOUND:')) {
      return apiError('Salah satu jenis sampah tidak ditemukan.', 400);
    }
    if (err instanceof Error && err.message.startsWith('STOK_TIDAK_CUKUP:')) {
      return apiError(`Stok gudang tidak mencukupi untuk ${err.message.split(':').slice(1).join(':')}.`, 422);
    }
    return handleApiError(err, 'POST /api/penjualan');
  }
}
