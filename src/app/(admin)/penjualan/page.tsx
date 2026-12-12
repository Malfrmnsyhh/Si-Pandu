// src/app/(admin)/penjualan/page.tsx
// Halaman Hilir: Stok Gudang & Penjualan ke Pengepul / BSI

import { FileSpreadsheet, Truck } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/rbac';
import { Button } from '@/components/ui/button';
import PenjualanManager from '@/components/features/PenjualanManager';

export const dynamic = 'force-dynamic';

export default async function PenjualanPage() {
  const user = await getSessionUser();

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
            <a href="/api/laporan/export?tipe=penjualan&format=xlsx">
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
              <span>Ekspor Excel</span>
            </a>
          </Button>
        )}
      </div>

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
