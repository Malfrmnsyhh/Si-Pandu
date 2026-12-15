// src/app/api/katalog/[id]/route.ts
// PATCH  /api/katalog/[id] - Ubah harga beli/jual, detail, atau status aktif (khusus ADMIN)
// DELETE /api/katalog/[id] - Nonaktifkan atau hapus jenis sampah (khusus ADMIN)

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePositiveIntId } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';

const SchemaUpdateKatalog = z.object({
  kategori: z.string().trim().min(2).transform((v) => v.toUpperCase()).optional(),
  nama: z.string().trim().min(2).optional(),
  hargaBeli: z.coerce.number().int().positive('Harga beli harus lebih dari Rp 0').optional(),
  hargaJualEst: z.coerce.number().int().min(0).optional(),
  satuan: z.enum(['kg', 'buah']).optional(),
  deskripsi: z.string().trim().max(500).nullable().optional(),
  aktif: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(['ADMIN']);
  if (error) return error;

  const { id: rawId } = await params;
  const id = parsePositiveIntId(rawId);
  if (!id) return apiError('ID katalog tidak valid.', 400);

  try {
    const body = await request.json();
    const validated = SchemaUpdateKatalog.parse(body);

    const updated = await prisma.kategoriSampah.update({
      where: { id },
      data: {
        ...(validated.kategori !== undefined ? { kategori: validated.kategori } : {}),
        ...(validated.nama !== undefined ? { nama: validated.nama } : {}),
        ...(validated.hargaBeli !== undefined ? { hargaBeli: validated.hargaBeli } : {}),
        ...(validated.hargaJualEst !== undefined
          ? { hargaJualEst: validated.hargaJualEst }
          : validated.hargaBeli !== undefined
            ? { hargaJualEst: validated.hargaBeli }
            : {}),
        ...(validated.satuan !== undefined ? { satuan: validated.satuan } : {}),
        ...(validated.deskripsi !== undefined ? { deskripsi: validated.deskripsi || null } : {}),
        ...(validated.aktif !== undefined ? { aktif: validated.aktif } : {}),
      },
    });

    return apiOk(updated, { message: `Katalog "${updated.nama}" berhasil diperbarui.` });
  } catch (err) {
    return handleApiError(err, 'PATCH /api/katalog/[id]');
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(['ADMIN']);
  if (error) return error;

  const { id: rawId } = await params;
  const id = parsePositiveIntId(rawId);
  if (!id) return apiError('ID katalog tidak valid.', 400);

  try {
    const existing = await prisma.kategoriSampah.findUnique({
      where: { id },
      include: { _count: { select: { setoranItems: true, penjualanItems: true } } },
    });
    if (!existing) return apiError('Jenis sampah tidak ditemukan.', 404);

    if (existing._count.setoranItems > 0 || existing._count.penjualanItems > 0) {
      await prisma.kategoriSampah.update({ where: { id }, data: { aktif: false } });
      return apiOk(
        { softDisabled: true },
        { message: 'Jenis sampah sudah dipakai di riwayat transaksi sehingga dinonaktifkan.' }
      );
    }

    await prisma.kategoriSampah.delete({ where: { id } });
    return apiOk({ deleted: true }, { message: 'Jenis sampah berhasil dihapus.' });
  } catch (err) {
    return handleApiError(err, 'DELETE /api/katalog/[id]');
  }
}
