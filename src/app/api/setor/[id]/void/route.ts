// src/app/api/setor/[id]/void/route.ts
// POST /api/setor/[id]/void - Pembatalan aman (Soft-Void) dengan rollback saldo, berat/unit, & stok atomik

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePositiveIntId } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';
import { isSameWibDay } from '@/lib/utils';

const SchemaVoid = z.object({
  alasanBatal: z.string().trim().min(5, 'Alasan pembatalan minimal 5 karakter').max(300),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error || !user) return error!;

  const { id: rawId } = await params;
  const id = parsePositiveIntId(rawId);
  if (!id) return apiError('ID nota tidak valid.', 400);

  try {
    const body = await request.json();
    const { alasanBatal } = SchemaVoid.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      const setoran = await tx.setoran.findUnique({
        where: { id },
        include: {
          items: true,
          nasabah: true,
          periode: { select: { status: true, nama: true } },
        },
      });

      if (!setoran) {
        return { kind: 'NOT_FOUND' as const };
      }

      if (setoran.periode?.status === 'DITUTUP') {
        return { kind: 'CLOSED_PERIOD' as const, periodeNama: setoran.periode.nama };
      }

      if (setoran.status === 'DIBATALKAN') {
        return { kind: 'ALREADY_VOID' as const };
      }

      // Aturan RBAC: PETUGAS hanya boleh void transaksi buatannya sendiri pada hari WIB yang sama
      if (user.role === 'PETUGAS') {
        if (setoran.petugasId !== user.id || !isSameWibDay(setoran.tanggal)) {
          return { kind: 'FORBIDDEN' as const };
        }
      }

      // Guard atomik: jika metode TABUNGAN, saldo nasabah saat ini harus >= totalRupiah agar tidak minus
      if (setoran.metode === 'TABUNGAN') {
        const decSaldo = await tx.nasabah.updateMany({
          where: { id: setoran.nasabahId, saldo: { gte: setoran.totalRupiah } },
          data: { saldo: { decrement: setoran.totalRupiah } },
        });

        if (decSaldo.count === 0) {
          return { kind: 'INSUFFICIENT_BALANCE' as const, currentSaldo: setoran.nasabah.saldo };
        }
      }

      // Rollback akumulasi berat/unit nasabah (cegah nilai minus akibat pembulatan float)
      const nextKg = Math.max(0, Number((setoran.nasabah.totalSampahKg - setoran.totalKg).toFixed(3)));
      const nextUnit = Math.max(
        0,
        Number((setoran.nasabah.totalSampahUnit - setoran.totalUnit).toFixed(3))
      );

      await tx.nasabah.update({
        where: { id: setoran.nasabahId },
        data: {
          totalSampahKg: nextKg,
          totalSampahUnit: nextUnit,
        },
      });

      // Rollback stok gudang per item (minimum 0)
      for (const item of setoran.items) {
        const kat = await tx.kategoriSampah.findUnique({
          where: { id: item.kategoriId },
          select: { stokTersedia: true },
        });
        if (kat) {
          const nextStok = Math.max(0, Number((kat.stokTersedia - item.jumlah).toFixed(3)));
          await tx.kategoriSampah.update({
            where: { id: item.kategoriId },
            data: { stokTersedia: nextStok },
          });
        }
      }

      // Tandai status nota menjadi DIBATALKAN (atomik cek status AKTIF)
      const marked = await tx.setoran.updateMany({
        where: { id: setoran.id, status: 'AKTIF' },
        data: {
          status: 'DIBATALKAN',
          alasanBatal,
          dibatalkanOlehId: user.id,
          dibatalkanPada: new Date(),
        },
      });

      if (marked.count === 0) {
        throw new Error('CONCURRENT_VOID');
      }

      return { kind: 'OK' as const, kodeNota: setoran.kodeNota };
    });

    if (result.kind === 'NOT_FOUND') {
      return apiError('Nota setoran tidak ditemukan.', 404);
    }
    if (result.kind === 'CLOSED_PERIOD') {
      return apiError(
        `Nota setoran berada pada ${result.periodeNama} yang sudah ditutup sehingga tidak dapat dibatalkan.`,
        409
      );
    }
    if (result.kind === 'ALREADY_VOID') {
      return apiError('Nota setoran ini sudah dibatalkan sebelumnya.', 409);
    }
    if (result.kind === 'FORBIDDEN') {
      return apiError(
        'Petugas hanya dapat membatalkan transaksi yang diinput sendiri pada hari yang sama. Hubungi Admin.',
        403
      );
    }
    if (result.kind === 'INSUFFICIENT_BALANCE') {
      return apiError(
        `Pembatalan ditolak: saldo nasabah saat ini (Rp ${result.currentSaldo.toLocaleString('id-ID')}) tidak mencukupi untuk mengembalikan nominal setoran (saldo sudah terlanjur dicairkan).`,
        422
      );
    }

    return apiOk(
      { kodeNota: result.kodeNota, status: 'DIBATALKAN' },
      { message: `Nota ${result.kodeNota} berhasil dibatalkan dan saldo/stok telah dikembalikan.` }
    );
  } catch (err) {
    if (err instanceof Error && err.message === 'CONCURRENT_VOID') {
      return apiError('Nota sudah dibatalkan oleh permintaan lain.', 409);
    }
    return handleApiError(err, 'POST /api/setor/[id]/void');
  }
}
