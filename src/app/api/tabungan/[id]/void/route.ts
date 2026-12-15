// src/app/api/tabungan/[id]/void/route.ts
// POST /api/tabungan/[id]/void - Pembatalan penarikan saldo (khusus ADMIN) + pengembalian saldo atomik

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePositiveIntId } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';

const SchemaVoidPenarikan = z.object({
  alasanBatal: z.string().trim().min(5, 'Alasan pembatalan minimal 5 karakter').max(300),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireRole(['ADMIN']);
  if (error || !user) return error!;

  const { id: rawId } = await params;
  const id = parsePositiveIntId(rawId);
  if (!id) return apiError('ID penarikan tidak valid.', 400);

  try {
    const body = await request.json();
    const { alasanBatal } = SchemaVoidPenarikan.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      const penarikan = await tx.penarikan.findUnique({
        where: { id },
        include: { periode: { select: { status: true, nama: true } } },
      });
      if (!penarikan) return { kind: 'NOT_FOUND' as const };
      if (penarikan.periode?.status === 'DITUTUP') {
        return { kind: 'CLOSED_PERIOD' as const, periodeNama: penarikan.periode.nama };
      }
      if (penarikan.status === 'DIBATALKAN') return { kind: 'ALREADY_VOID' as const };

      const marked = await tx.penarikan.updateMany({
        where: { id: penarikan.id, status: 'AKTIF' },
        data: {
          status: 'DIBATALKAN',
          alasanBatal,
          dibatalkanOlehId: user.id,
          dibatalkanPada: new Date(),
        },
      });
      if (marked.count === 0) return { kind: 'ALREADY_VOID' as const };

      // Kembalikan saldo ke nasabah
      await tx.nasabah.update({
        where: { id: penarikan.nasabahId },
        data: { saldo: { increment: penarikan.nominal } },
      });

      return { kind: 'OK' as const, kodePenarikan: penarikan.kodePenarikan };
    });

    if (result.kind === 'NOT_FOUND') {
      return apiError('Data penarikan tidak ditemukan.', 404);
    }
    if (result.kind === 'CLOSED_PERIOD') {
      return apiError(
        `Transaksi penarikan berada pada ${result.periodeNama} yang sudah ditutup sehingga tidak dapat dibatalkan.`,
        409
      );
    }
    if (result.kind === 'ALREADY_VOID') {
      return apiError('Penarikan ini sudah dibatalkan sebelumnya.', 409);
    }

    return apiOk(
      { kodePenarikan: result.kodePenarikan, status: 'DIBATALKAN' },
      { message: `Penarikan ${result.kodePenarikan} dibatalkan dan saldo warga telah dikembalikan.` }
    );
  } catch (err) {
    return handleApiError(err, 'POST /api/tabungan/[id]/void');
  }
}
