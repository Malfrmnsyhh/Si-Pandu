// src/app/api/periode/[id]/route.ts
// GET /api/periode/[id] - Detail arsip periode beserta snapshot per warga

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePositiveIntId } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error) return error;

  const { id: rawId } = await params;
  const id = parsePositiveIntId(rawId);
  if (!id) return apiError('ID periode tidak valid.', 400);

  try {
    const periode = await prisma.periode.findUnique({
      where: { id },
      include: {
        ditutupOleh: { select: { nama: true } },
        ringkasanNasabah: {
          orderBy: [{ totalNilaiSetor: 'desc' }, { saldoAkhir: 'desc' }],
          include: {
            nasabah: { select: { id: true, kodeNasabah: true, nama: true, rt: true, rw: true } },
          },
        },
      },
    });

    if (!periode) {
      return apiError('Periode tidak ditemukan.', 404);
    }

    return apiOk(periode);
  } catch (err) {
    return handleApiError(err, 'GET /api/periode/[id]');
  }
}
