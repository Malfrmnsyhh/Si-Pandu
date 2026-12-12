// src/app/api/portal/ringkasan/route.ts
// GET /api/portal/ringkasan - Data ringkasan pribadi warga (anti-IDOR: nasabahId eksklusif dari sesi JWT)

import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { user, error } = await requireRole(['NASABAH']);
  if (error || !user) return error!;

  if (!user.nasabahId) {
    return apiError('Akun ini belum terhubung dengan data nasabah.', 404);
  }

  try {
    const nasabah = await prisma.nasabah.findUnique({
      where: { id: user.nasabahId },
      include: {
        setoran: {
          orderBy: { tanggal: 'desc' },
          take: 30,
          include: {
            petugas: { select: { nama: true } },
            items: { include: { kategori: { select: { nama: true, kode: true } } } },
          },
        },
        penarikan: {
          orderBy: { tanggal: 'desc' },
          take: 30,
          include: { petugas: { select: { nama: true } } },
        },
      },
    });

    if (!nasabah) return apiError('Data nasabah tidak ditemukan.', 404);
    return apiOk(nasabah);
  } catch (err) {
    return handleApiError(err, 'GET /api/portal/ringkasan');
  }
}
