// src/app/api/portal/setor/[id]/route.ts
// GET /api/portal/setor/[id] - Detail nota pribadi untuk cetak struk (strict ownership check anti-IDOR)

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePositiveIntId } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireRole(['NASABAH']);
  if (error || !user) return error!;

  if (!user.nasabahId) {
    return apiError('Akun tidak terhubung dengan data warga.', 403);
  }

  const { id: rawId } = await params;
  const id = parsePositiveIntId(rawId);
  if (!id) return apiError('ID nota tidak valid.', 400);

  try {
    const setoran = await prisma.setoran.findUnique({
      where: { id },
      include: {
        nasabah: { select: { id: true, nama: true, kodeNasabah: true } },
        petugas: { select: { nama: true } },
        items: { include: { kategori: { select: { nama: true } } } },
      },
    });

    if (!setoran) {
      return apiError('Nota tidak ditemukan.', 404);
    }

    // Strict ownership guard: cegah akses nota milik warga lain (IDOR)
    if (setoran.nasabahId !== user.nasabahId) {
      return apiError('Anda tidak memiliki izin melihat nota milik warga lain.', 403);
    }

    return apiOk(setoran);
  } catch (err) {
    return handleApiError(err, 'GET /api/portal/setor/[id]');
  }
}
