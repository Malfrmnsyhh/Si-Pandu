// src/app/api/periode/tutup/route.ts
// POST /api/periode/tutup - Tutup Buku Periode Aktif (Metode A: Saldo Lanjut / Carry-over)

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiError, apiOk, handleApiError } from '@/lib/api-response';
import { tutupPeriodeMetodeA } from '@/lib/periode';
import { requireRole } from '@/lib/rbac';

const SchemaTutupPeriode = z.object({
  kodePeriodeBaru: z
    .string()
    .trim()
    .min(2, 'Kode periode baru minimal 2 karakter')
    .max(20, 'Kode periode baru maksimal 20 karakter'),
  namaPeriodeBaru: z
    .string()
    .trim()
    .min(3, 'Nama periode baru minimal 3 karakter')
    .max(60, 'Nama periode baru maksimal 60 karakter'),
  catatan: z.string().trim().max(300).optional().or(z.literal('')),
  konfirmasi: z
    .string()
    .trim()
    .refine((v) => v.toUpperCase() === 'TUTUP PERIODE', {
      message: 'Ketik "TUTUP PERIODE" untuk mengonfirmasi tutup buku.',
    }),
});

export async function POST(request: NextRequest) {
  const { user, error } = await requireRole(['ADMIN']);
  if (error || !user) return error!;

  try {
    const body = await request.json();
    const validated = SchemaTutupPeriode.parse(body);

    const result = await tutupPeriodeMetodeA({
      ditutupOlehId: user.id,
      kodePeriodeBaru: validated.kodePeriodeBaru,
      namaPeriodeBaru: validated.namaPeriodeBaru,
      catatan: validated.catatan,
    });

    return apiOk(result, {
      message: `Periode berhasil ditutup. Periode baru "${result.newPeriode.nama}" aktif dengan saldo warga Rp ${result.totalSaldoCarryOver.toLocaleString('id-ID')} tetap tersimpan utuh.`,
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('DUPLICATE_KODE:')) {
      const kode = err.message.split(':')[1] ?? '';
      return apiError(`Kode periode "${kode}" sudah pernah digunakan. Gunakan kode lain.`, 409);
    }
    if (err instanceof Error && err.message === 'CONCURRENT_CLOSE') {
      return apiError('Periode ini baru saja ditutup oleh proses lain.', 409);
    }
    return handleApiError(err, 'POST /api/periode/tutup');
  }
}
