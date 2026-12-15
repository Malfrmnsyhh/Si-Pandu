// src/app/api/periode/route.ts
// GET /api/periode - Daftar periode aktif & arsip riwayat periode sebelumnya

import { prisma } from '@/lib/prisma';
import { apiOk, handleApiError } from '@/lib/api-response';
import { ensureActivePeriode, suggestNextPeriode } from '@/lib/periode';
import { requireRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error) return error;

  try {
    const activePeriode = await ensureActivePeriode();

    const [
      allPeriodes,
      nasabahAgg,
      setorAgg,
      tarikAgg,
      penjualanAgg,
      stokList,
    ] = await Promise.all([
      prisma.periode.findMany({
        orderBy: [{ status: 'asc' }, { tanggalMulai: 'desc' }, { id: 'desc' }],
        include: {
          ditutupOleh: { select: { nama: true } },
          _count: { select: { setorans: true, penarikans: true, penjualans: true } },
        },
      }),
      prisma.nasabah.aggregate({
        _sum: { saldo: true, totalSampahKg: true, totalSampahUnit: true },
        where: { aktif: true },
      }),
      prisma.setoran.aggregate({
        where: { periodeId: activePeriode.id, status: 'AKTIF' },
        _sum: { totalKg: true, totalUnit: true, totalRupiah: true },
        _count: { id: true },
      }),
      prisma.penarikan.aggregate({
        where: { periodeId: activePeriode.id, status: 'AKTIF' },
        _sum: { nominal: true },
        _count: { id: true },
      }),
      prisma.penjualanPengepul.aggregate({
        where: { periodeId: activePeriode.id },
        _sum: { totalPendapatan: true },
        _count: { id: true },
      }),
      prisma.kategoriSampah.findMany({
        where: { stokTersedia: { gt: 0 } },
        select: { stokTersedia: true, hargaBeli: true },
      }),
    ]);

    const suggestedNext = suggestNextPeriode(
      activePeriode.kode,
      allPeriodes.map((p) => p.kode)
    );

    const estimasiNilaiStok = stokList.reduce(
      (acc, s) => acc + Math.round(s.stokTersedia * s.hargaBeli),
      0
    );

    return apiOk({
      activePeriode,
      suggestedNext,
      liveStats: {
        totalKg: nasabahAgg._sum.totalSampahKg ?? setorAgg._sum.totalKg ?? 0,
        totalUnit: nasabahAgg._sum.totalSampahUnit ?? setorAgg._sum.totalUnit ?? 0,
        totalNilaiSetor: setorAgg._sum.totalRupiah ?? 0,
        jumlahSetoran: setorAgg._count.id,
        totalPenarikan: tarikAgg._sum.nominal ?? 0,
        jumlahPenarikan: tarikAgg._count.id,
        totalPenjualan: penjualanAgg._sum.totalPendapatan ?? 0,
        jumlahPenjualan: penjualanAgg._count.id,
        totalSaldoWarga: nasabahAgg._sum.saldo ?? 0,
        estimasiNilaiStok,
      },
      periodes: allPeriodes,
    });
  } catch (err) {
    return handleApiError(err, 'GET /api/periode');
  }
}
