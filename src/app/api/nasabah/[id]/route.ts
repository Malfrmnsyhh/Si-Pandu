// src/app/api/nasabah/[id]/route.ts
// GET    /api/nasabah/[id] - Detail nasabah & riwayat transaksi
// PATCH  /api/nasabah/[id] - Edit profil nasabah / aktif-nonaktif / buat akun portal
// DELETE /api/nasabah/[id] - Nonaktifkan atau hapus nasabah (khusus ADMIN)

import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiOk, handleApiError, parsePositiveIntId } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';

const SchemaEditNasabah = z.object({
  nama: z.string().trim().min(3, 'Nama minimal 3 karakter').optional(),
  nik: z.string().trim().max(20).nullable().optional().or(z.literal('')),
  noHp: z.string().trim().max(20).nullable().optional().or(z.literal('')),
  rt: z.string().trim().max(10).nullable().optional().or(z.literal('')),
  rw: z.string().trim().max(10).nullable().optional().or(z.literal('')),
  aktif: z.boolean().optional(),
  buatAkun: z.boolean().optional(),
  email: z.string().trim().email('Format email tidak valid').optional().or(z.literal('')),
  passwordAkun: z.string().min(6, 'Kata sandi minimal 6 karakter').optional().or(z.literal('')),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error) return error;

  const { id: rawId } = await params;
  const id = parsePositiveIntId(rawId);
  if (!id) return apiError('ID nasabah tidak valid.', 400);

  try {
    const nasabah = await prisma.nasabah.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, username: true, email: true, emailVerifiedAt: true, aktif: true } },
        setoran: {
          orderBy: { tanggal: 'desc' },
          take: 30,
          include: {
            petugas: { select: { nama: true } },
            items: { include: { kategori: { select: { nama: true, satuan: true } } } },
          },
        },
        penarikan: {
          orderBy: { tanggal: 'desc' },
          take: 30,
          include: { petugas: { select: { nama: true } } },
        },
      },
    });

    if (!nasabah) return apiError('Nasabah tidak ditemukan.', 404);
    return apiOk(nasabah);
  } catch (err) {
    return handleApiError(err, 'GET /api/nasabah/[id]');
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error || !user) return error!;

  const { id: rawId } = await params;
  const id = parsePositiveIntId(rawId);
  if (!id) return apiError('ID nasabah tidak valid.', 400);

  try {
    const body = await request.json();
    const validated = SchemaEditNasabah.parse(body);

    const existing = await prisma.nasabah.findUnique({
      where: { id },
      include: { user: { select: { id: true } } },
    });
    if (!existing) return apiError('Nasabah tidak ditemukan.', 404);

    if (validated.aktif !== undefined && user.role !== 'ADMIN') {
      return apiError('Hanya Admin yang dapat mengubah status aktif nasabah.', 403);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nasabah = await tx.nasabah.update({
        where: { id },
        data: {
          ...(validated.nama !== undefined ? { nama: validated.nama } : {}),
          ...(validated.nik !== undefined ? { nik: validated.nik || null } : {}),
          ...(validated.noHp !== undefined ? { noHp: validated.noHp || null } : {}),
          ...(validated.rt !== undefined ? { rt: validated.rt || null } : {}),
          ...(validated.rw !== undefined ? { rw: validated.rw || null } : {}),
          ...(validated.aktif !== undefined ? { aktif: validated.aktif } : {}),
        },
      });

      // Sinkronkan nama & status aktif ke akun portal jika ada
      if (existing.user && (validated.nama !== undefined || validated.aktif !== undefined)) {
        await tx.user.update({
          where: { id: existing.user.id },
          data: {
            ...(validated.nama !== undefined ? { nama: validated.nama } : {}),
            ...(validated.aktif !== undefined ? { aktif: validated.aktif } : {}),
          },
        });
      }

      // Opsi buatkan akun portal bagi nasabah yang belum punya akun
      if (validated.buatAkun && !existing.user) {
        const normalizedEmail = validated.email ? validated.email.toLowerCase() : null;
        const hash = await bcrypt.hash(validated.passwordAkun || 'warga123', 12);
        await tx.user.create({
          data: {
            username: nasabah.kodeNasabah.toLowerCase(),
            email: normalizedEmail,
            password: hash,
            nama: nasabah.nama,
            role: 'NASABAH',
            aktif: nasabah.aktif,
            nasabahId: nasabah.id,
          },
        });
      }

      return nasabah;
    });

    return apiOk(updated, { message: 'Data nasabah berhasil diperbarui.' });
  } catch (err) {
    return handleApiError(err, 'PATCH /api/nasabah/[id]');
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
  if (!id) return apiError('ID nasabah tidak valid.', 400);

  try {
    const existing = await prisma.nasabah.findUnique({
      where: { id },
      include: {
        user: { select: { id: true } },
        _count: { select: { setoran: true, penarikan: true } },
      },
    });
    if (!existing) return apiError('Nasabah tidak ditemukan.', 404);

    // Jika sudah punya histori transaksi atau saldo > 0 → soft-disable agar audit tetap utuh
    if (existing._count.setoran > 0 || existing._count.penarikan > 0 || existing.saldo > 0) {
      await prisma.$transaction(async (tx) => {
        await tx.nasabah.update({ where: { id }, data: { aktif: false } });
        if (existing.user) {
          await tx.user.update({ where: { id: existing.user.id }, data: { aktif: false } });
        }
      });
      return apiOk(
        { softDisabled: true },
        {
          message:
            'Nasabah memiliki histori transaksi/saldo sehingga dinonaktifkan (bukan dihapus permanen) demi keutuhan pembukuan.',
        }
      );
    }

    await prisma.$transaction(async (tx) => {
      if (existing.user) {
        await tx.user.delete({ where: { id: existing.user.id } });
      }
      await tx.nasabah.delete({ where: { id } });
    });

    return apiOk({ deleted: true }, { message: 'Data nasabah berhasil dihapus permanen.' });
  } catch (err) {
    return handleApiError(err, 'DELETE /api/nasabah/[id]');
  }
}
