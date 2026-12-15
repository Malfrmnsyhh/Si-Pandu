// src/app/api/laporan/kas/route.ts
// GET /api/laporan/kas - Rekapitulasi Kas (Masuk Pengepul, Keluar Tunai & Penarikan, Kewajiban Saldo)

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiOk, handleApiError } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';
import { parseWibDateRange } from '@/lib/utils';

export async function GET(request: NextRequest) {
  const { error } = await requireRole(['ADMIN']);
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const periodeParam = searchParams.get('periodeId') || '';
    const parsedPeriodeId =
      periodeParam && periodeParam !== 'all' ? Number.parseInt(periodeParam, 10) : NaN;
    const periodeFilter =
      Number.isSafeInteger(parsedPeriodeId) && parsedPeriodeId > 0
        ? { periodeId: parsedPeriodeId }
        : {};
    const range = parseWibDateRange(searchParams.get('from'), searchParams.get('to'));
    const dateFilter = range ? { tanggal: range } : {};

    const [
      setorTabungan,
      setorTunai,
      penarikanAktif,
      penjualanHilir,
      kewajibanSaldo,
      stokGudang,
    ] = await Promise.all([
      prisma.setoran.aggregate({
        _sum: { totalRupiah: true, totalKg: true, totalUnit: true },
        _count: { id: true },
        where: { status: 'AKTIF', metode: 'TABUNGAN', ...periodeFilter, ...dateFilter },
      }),
      prisma.setoran.aggregate({
        _sum: { totalRupiah: true, totalKg: true, totalUnit: true },
        _count: { id: true },
        where: { status: 'AKTIF', metode: 'TUNAI', ...periodeFilter, ...dateFilter },
      }),
      prisma.penarikan.aggregate({
        _sum: { nominal: true },
        _count: { id: true },
        where: { status: 'AKTIF', ...periodeFilter, ...dateFilter },
      }),
      prisma.penjualanPengepul.aggregate({
        _sum: { totalPendapatan: true, totalKg: true, totalUnit: true },
        _count: { id: true },
        where: { ...periodeFilter, ...dateFilter },
      }),
      prisma.nasabah.aggregate({
        _sum: { saldo: true },
        where: { aktif: true },
      }),
      prisma.kategoriSampah.findMany({
        where: { stokTersedia: { gt: 0 } },
        select: { stokTersedia: true, hargaBeli: true, satuan: true },
      }),
    ]);

    const kasMasukPengepul = penjualanHilir._sum.totalPendapatan ?? 0;
    const kasKeluarSetorTunai = setorTunai._sum.totalRupiah ?? 0;
    const kasKeluarPenarikan = penarikanAktif._sum.nominal ?? 0;
    const totalKasKeluar = kasKeluarSetorTunai + kasKeluarPenarikan;
    const arusKasBersih = kasMasukPengepul - totalKasKeluar;
    const estimasiNilaiStokGudang = stokGudang.reduce(
      (acc, s) => acc + Math.round(s.stokTersedia * s.hargaBeli),
      0
    );

    return apiOk({
      kasMasukPengepul,
      kasKeluarSetorTunai,
      kasKeluarPenarikan,
      totalKasKeluar,
      arusKasBersih,
      nilaiSetoranTabungan: setorTabungan._sum.totalRupiah ?? 0,
      totalSetorKg: (setorTabungan._sum.totalKg ?? 0) + (setorTunai._sum.totalKg ?? 0),
      totalSetorUnit: (setorTabungan._sum.totalUnit ?? 0) + (setorTunai._sum.totalUnit ?? 0),
      totalJualKg: penjualanHilir._sum.totalKg ?? 0,
      totalJualUnit: penjualanHilir._sum.totalUnit ?? 0,
      kewajibanSaldoWarga: kewajibanSaldo._sum.saldo ?? 0,
      estimasiNilaiStokGudang,
      jumlahTransaksi: {
        setorTabungan: setorTabungan._count.id,
        setorTunai: setorTunai._count.id,
        penarikan: penarikanAktif._count.id,
        penjualanPengepul: penjualanHilir._count.id,
      },
    });
  } catch (err) {
    return handleApiError(err, 'GET /api/laporan/kas');
  }
}
