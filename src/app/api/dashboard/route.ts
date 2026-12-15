// src/app/api/dashboard/route.ts
// GET /api/dashboard - Ringkasan KPI & grafik untuk Dashboard v2 (hanya transaksi AKTIF)

import { prisma } from '@/lib/prisma';
import { apiOk, handleApiError } from '@/lib/api-response';
import { ensureActivePeriode } from '@/lib/periode';
import { requireRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error) return error;

  try {
    const activePeriode = await ensureActivePeriode();
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalNasabah,
      aggNasabah,
      nilaiSetorBulanIni,
      kasMasukBulanIni,
      tren7Hari,
      distribusiKategori,
      notaTerbaru,
    ] = await Promise.all([
      prisma.nasabah.count({ where: { aktif: true } }),
      prisma.nasabah.aggregate({
        _sum: { totalSampahKg: true, totalSampahUnit: true, saldo: true },
        where: { aktif: true },
      }),
      prisma.setoran.aggregate({
        _sum: { totalRupiah: true },
        where: { status: 'AKTIF', periodeId: activePeriode.id, tanggal: { gte: startOfMonth } },
      }),
      prisma.penjualanPengepul.aggregate({
        _sum: { totalPendapatan: true },
        where: { periodeId: activePeriode.id, tanggal: { gte: startOfMonth } },
      }),
      prisma.$queryRaw<{ tanggal: string; totalKg: number; totalNilai: number }[]>`
        SELECT
          TO_CHAR((tanggal AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS tanggal,
          CAST(COALESCE(SUM(total_kg), 0) AS DOUBLE PRECISION) AS "totalKg",
          CAST(COALESCE(SUM(total_rupiah), 0) AS DOUBLE PRECISION) AS "totalNilai"
        FROM setorans
        WHERE status = 'AKTIF' AND periode_id = ${activePeriode.id} AND tanggal >= NOW() - INTERVAL '7 days'
        GROUP BY TO_CHAR((tanggal AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')
        ORDER BY tanggal ASC
      `,
      prisma.$queryRaw<{ kategori: string; totalKg: number }[]>`
        SELECT
          ks.kategori,
          CAST(COALESCE(SUM(si.jumlah), 0) AS DOUBLE PRECISION) AS "totalKg"
        FROM setoran_items si
        JOIN setorans s ON si.setoran_id = s.id
        JOIN kategori_sampahs ks ON si.kategori_id = ks.id
        WHERE s.status = 'AKTIF' AND s.periode_id = ${activePeriode.id} AND LOWER(si.satuan) = 'kg'
        GROUP BY ks.kategori
        ORDER BY "totalKg" DESC
        LIMIT 6
      `,
      prisma.setoran.findMany({
        take: 5,
        where: { status: 'AKTIF', periodeId: activePeriode.id },
        orderBy: { tanggal: 'desc' },
        include: {
          nasabah: { select: { nama: true, kodeNasabah: true } },
          items: { include: { kategori: { select: { nama: true } } } },
        },
      }),
    ]);

    return apiOk({
      activePeriode,
      metrik: {
        totalNasabah,
        totalSampahKg: aggNasabah._sum.totalSampahKg ?? 0,
        totalSampahUnit: aggNasabah._sum.totalSampahUnit ?? 0,
        totalSaldoWarga: aggNasabah._sum.saldo ?? 0,
        nilaiSetoranBulanIni: nilaiSetorBulanIni._sum.totalRupiah ?? 0,
        kasMasukBulanIni: kasMasukBulanIni._sum.totalPendapatan ?? 0,
      },
      tren7Hari: tren7Hari.map((t) => ({
        tanggal: t.tanggal,
        totalBerat: Number(t.totalKg),
        totalNilai: Number(t.totalNilai),
      })),
      distribusiKategori: distribusiKategori.map((d) => ({
        kategori: d.kategori,
        totalBerat: Number(d.totalKg),
      })),
      notaTerbaru,
    });
  } catch (err) {
    return handleApiError(err, 'GET /api/dashboard');
  }
}
