// src/app/api/laporan/export/route.ts
// GET /api/laporan/export?tipe=setor|penarikan|penjualan&format=xlsx|csv&from=...&to=...&q=...

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, handleApiError } from '@/lib/api-response';
import { requireRole } from '@/lib/rbac';
import { buildExcelBuffer, buildSafeCsv } from '@/lib/export';
import { formatTanggalPendek, getWibDateKey, parseWibDateRange } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { user, error } = await requireRole(['ADMIN', 'PETUGAS']);
  if (error || !user) return error!;

  try {
    const { searchParams } = new URL(request.url);
    const tipe = (searchParams.get('tipe') || 'setor').toLowerCase();
    const format = (searchParams.get('format') || 'xlsx').toLowerCase();
    const q = searchParams.get('q')?.trim() || '';
    const periodeParam = searchParams.get('periodeId') || '';
    const parsedPeriodeId =
      periodeParam && periodeParam !== 'all' ? Number.parseInt(periodeParam, 10) : NaN;
    const periodeFilter =
      Number.isSafeInteger(parsedPeriodeId) && parsedPeriodeId > 0
        ? { periodeId: parsedPeriodeId }
        : {};
    const range = parseWibDateRange(searchParams.get('from'), searchParams.get('to'));

    if (!['setor', 'penarikan', 'penjualan'].includes(tipe)) {
      return apiError('Parameter tipe laporan tidak valid (setor, penarikan, penjualan).', 400);
    }
    if (!['xlsx', 'csv'].includes(format)) {
      return apiError('Parameter format tidak valid (xlsx atau csv).', 400);
    }

    // RBAC: PETUGAS hanya boleh ekspor laporan setoran
    if (user.role === 'PETUGAS' && tipe !== 'setor') {
      return apiError('Hanya Admin yang dapat mengekspor laporan penarikan & penjualan.', 403);
    }

    const todayKey = getWibDateKey(new Date());
    let headers: string[] = [];
    let rows: Array<Array<unknown>> = [];
    let sheetName = 'Laporan';
    let title = 'Laporan Si Pandu';
    let filePrefix = 'Laporan_SiPandu';

    if (tipe === 'setor') {
      const setorans = await prisma.setoran.findMany({
        where: {
          ...periodeFilter,
          ...(range ? { tanggal: range } : {}),
          ...(q
            ? {
                OR: [
                  { kodeNota: { contains: q, mode: 'insensitive' } },
                  { nasabah: { nama: { contains: q, mode: 'insensitive' } } },
                ],
              }
            : {}),
        },
        orderBy: { tanggal: 'desc' },
        take: 5000,
        include: {
          nasabah: { select: { nama: true, kodeNasabah: true, rt: true, rw: true } },
          petugas: { select: { nama: true } },
          items: { include: { kategori: { select: { kategori: true, nama: true } } } },
        },
      });

      sheetName = 'Setoran Sampah';
      title = `Laporan Setoran Sampah Si Pandu (${todayKey})`;
      filePrefix = 'Laporan_Setoran_SiPandu';
      headers = [
        'No',
        'Kode Nota',
        'Tanggal (WIB)',
        'Kode Warga',
        'Nama Warga',
        'RT/RW',
        'Kategori',
        'Jenis Sampah',
        'Jumlah',
        'Satuan',
        'Harga Satuan (Rp)',
        'Subtotal (Rp)',
        'Metode',
        'Status',
        'Petugas',
      ];

      let no = 1;
      for (const s of setorans) {
        for (const it of s.items) {
          rows.push([
            no++,
            s.kodeNota,
            formatTanggalPendek(s.tanggal),
            s.nasabah.kodeNasabah,
            s.nasabah.nama,
            `RT ${s.nasabah.rt ?? '-'} / RW ${s.nasabah.rw ?? '-'}`,
            it.kategori.kategori,
            it.kategori.nama,
            it.jumlah,
            it.satuan,
            it.hargaSatuan,
            it.subtotalRupiah,
            s.metode === 'TABUNGAN' ? 'Tabungan' : 'Tunai',
            s.status,
            s.petugas.nama,
          ]);
        }
      }
    } else if (tipe === 'penarikan') {
      const list = await prisma.penarikan.findMany({
        where: {
          ...periodeFilter,
          ...(range ? { tanggal: range } : {}),
        },
        orderBy: { tanggal: 'desc' },
        take: 5000,
        include: {
          nasabah: { select: { kodeNasabah: true, nama: true } },
          petugas: { select: { nama: true } },
        },
      });

      sheetName = 'Penarikan Saldo';
      title = `Laporan Penarikan Saldo Warga Si Pandu (${todayKey})`;
      filePrefix = 'Laporan_Penarikan_SiPandu';
      headers = [
        'No',
        'Kode Penarikan',
        'Tanggal (WIB)',
        'Kode Warga',
        'Nama Warga',
        'Nominal (Rp)',
        'Catatan',
        'Status',
        'Petugas',
      ];
      rows = list.map((p, i) => [
        i + 1,
        p.kodePenarikan,
        formatTanggalPendek(p.tanggal),
        p.nasabah.kodeNasabah,
        p.nasabah.nama,
        p.nominal,
        p.catatan ?? 'Penarikan tunai',
        p.status,
        p.petugas.nama,
      ]);
    } else {
      const list = await prisma.penjualanPengepul.findMany({
        where: {
          ...periodeFilter,
          ...(range ? { tanggal: range } : {}),
        },
        orderBy: { tanggal: 'desc' },
        take: 5000,
        include: {
          petugas: { select: { nama: true } },
          items: { include: { kategori: { select: { nama: true, kategori: true } } } },
        },
      });

      sheetName = 'Penjualan Pengepul';
      title = `Laporan Penjualan ke Pengepul / BSI (${todayKey})`;
      filePrefix = 'Laporan_Penjualan_Pengepul';
      headers = [
        'No',
        'Kode Penjualan',
        'Tanggal (WIB)',
        'Pengepul / BSI',
        'Jenis Sampah',
        'Jumlah',
        'Satuan',
        'Harga Jual (Rp)',
        'Subtotal (Rp)',
        'Petugas',
        'Catatan',
      ];
      let no = 1;
      for (const p of list) {
        for (const it of p.items) {
          rows.push([
            no++,
            p.kodePenjualan,
            formatTanggalPendek(p.tanggal),
            p.namaPengepul,
            it.kategori.nama,
            it.jumlah,
            it.satuan,
            it.hargaJual,
            it.subtotalRupiah,
            p.petugas.nama,
            p.catatan ?? '',
          ]);
        }
      }
    }

    if (format === 'csv') {
      const csv = buildSafeCsv(headers, rows);
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filePrefix}_${todayKey}.csv"`,
        },
      });
    }

    const buffer = await buildExcelBuffer({ sheetName, title, headers, rows });
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filePrefix}_${todayKey}.xlsx"`,
      },
    });
  } catch (err) {
    return handleApiError(err, 'GET /api/laporan/export');
  }
}
