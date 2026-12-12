// src/app/api/setor/[id]/route.ts
// GET /api/setor/[id] - Detail lengkap 1 nota setoran (untuk cetak struk)

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePositiveIntId } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error) return error;

  const { id: rawId } = await params;
  const id = parsePositiveIntId(rawId);
  if (!id) return apiError('ID nota tidak valid.', 400);

  try {
    const setoran = await prisma.setoran.findUnique({
      where: { id },
      include: {
        nasabah: { select: { id: true, nama: true, kodeNasabah: true, rt: true, rw: true } },
        petugas: { select: { id: true, nama: true } },
        dibatalkanOleh: { select: { nama: true } },
        items: {
          include: { kategori: { select: { id: true, kode: true, nama: true, kategori: true } } },
        },
      },
    });

    if (!setoran) return apiError('Nota setoran tidak ditemukan.', 404);
    return apiOk(setoran);
  } catch (err) {
    return handleApiError(err, 'GET /api/setor/[id]');
  }
}
