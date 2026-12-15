// src/app/(admin)/penjualan/page.tsx
// Halaman Hilir: Stok Gudang & Penjualan ke Pengepul / BSI

import { FileSpreadsheet, Truck } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { ensureActivePeriode } from '@/lib/periode';
import { getSessionUser } from '@/lib/rbac';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import PenjualanManager from '@/components/features/PenjualanManager';

export const dynamic = 'force-dynamic';

export default async function PenjualanPage({
  searchParams,
}: {
  searchParams: Promise<{ periodeId?: string }>;
}) {
  const [user, activePeriode, allPeriodes] = await Promise.all([
    getSessionUser(),
    ensureActivePeriode(),
    prisma.periode.findMany({
      orderBy: [{ tanggalMulai: 'desc' }, { id: 'desc' }],
      select: { id: true, nama: true, status: true },
    }),
  ]);
  const params = await searchParams;
  const periodeParam = params.periodeId ?? String(activePeriode.id);
  const parsedPeriodeId =
    periodeParam !== 'all' ? Number.parseInt(periodeParam, 10) : NaN;
  const periodeWhere =
    Number.isSafeInteger(parsedPeriodeId) && parsedPeriodeId > 0
      ? { periodeId: parsedPeriodeId }
      : {};

  const [stokList, penjualanList] = await Promise.all([
    prisma.kategoriSampah.findMany({
      where: { stokTersedia: { gt: 0 } },
      orderBy: [{ stokTersedia: 'desc' }, { nama: 'asc' }],
      select: {
        id: true,
        kode: true,
        kategori: true,
        nama: true,
        satuan: true,
        hargaBeli: true,
        hargaJualEst: true,
        stokTersedia: true,
      },
    }),
    prisma.penjualanPengepul.findMany({
      where: periodeWhere,
      orderBy: { tanggal: 'desc' },
      take: 30,
      include: {
        petugas: { select: { nama: true } },
        items: { include: { kategori: { select: { nama: true } } } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <Truck className="h-6 w-6 text-emerald-700" />
            Penjualan Sampah ke Pengepul / BSI
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola stok sampah terkumpul di gudang dan catat pemasukan kas dari penjualan hilir.
          </p>
        </div>
        {user?.role === 'ADMIN' && (
          <Button asChild variant="outline">
            <a href={`/api/laporan/export?tipe=penjualan&format=xlsx&periodeId=${periodeParam}`}>
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
              <span>Ekspor Excel</span>
            </a>
          </Button>
        )}
      </div>

      {/* Filter Periode Riwayat Penjualan */}
      <Card>
        <CardContent className="pt-5">
          <form method="GET" action="/penjualan" className="flex flex-wrap items-end gap-3">
            <div className="min-w-[220px] flex-1 sm:max-w-xs">
              <label htmlFor="per-jual" className="mb-1.5 block text-xs font-bold text-slate-600">
                Periode Riwayat Penjualan
              </label>
              <select
                id="per-jual"
                name="periodeId"
                defaultValue={periodeParam}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="all">Semua Periode</option>
                {allPeriodes.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.nama} ({p.status === 'AKTIF' ? 'Aktif' : 'Arsip'})
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit">Terapkan</Button>
          </form>
        </CardContent>
      </Card>

      <PenjualanManager
        role={user?.role ?? 'PETUGAS'}
        stokList={stokList}
        penjualanList={penjualanList.map((p) => ({
          id: p.id,
          kodePenjualan: p.kodePenjualan,
          namaPengepul: p.namaPengepul,
          tanggal: p.tanggal.toISOString(),
          petugasNama: p.petugas.nama,
          totalKg: p.totalKg,
          totalUnit: p.totalUnit,
          totalPendapatan: p.totalPendapatan,
          catatan: p.catatan,
          items: p.items.map((it) => ({
            id: it.id,
            namaKategori: it.kategori.nama,
            jumlah: it.jumlah,
            satuan: it.satuan,
            hargaJual: it.hargaJual,
            subtotalRupiah: it.subtotalRupiah,
          })),
        }))}
      />
    </div>
  );
}
