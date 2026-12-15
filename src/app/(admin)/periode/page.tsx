// src/app/(admin)/periode/page.tsx
// Halaman Periode & Tutup Buku Tahunan (khusus ADMIN)

import { redirect } from 'next/navigation';
import { CalendarRange } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { ensureActivePeriode, suggestNextPeriode } from '@/lib/periode';
import { getSessionUser } from '@/lib/rbac';
import PeriodeManager from '@/components/features/PeriodeManager';

export const dynamic = 'force-dynamic';

export default async function PeriodePage() {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.role !== 'ADMIN') redirect('/dashboard');

  const activePeriode = await ensureActivePeriode();

  const [allPeriodes, nasabahAgg, setorAgg, tarikAgg, penjualanAgg, stokList] = await Promise.all([
    prisma.periode.findMany({
      orderBy: [{ tanggalMulai: 'desc' }, { id: 'desc' }],
      include: {
        ditutupOleh: { select: { nama: true } },
        _count: { select: { setorans: true } },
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

  const toRow = (p: (typeof allPeriodes)[number]) => ({
    id: p.id,
    kode: p.kode,
    nama: p.nama,
    tanggalMulai: p.tanggalMulai.toISOString(),
    tanggalSelesai: p.tanggalSelesai ? p.tanggalSelesai.toISOString() : null,
    status: p.status,
    catatan: p.catatan,
    totalKg: p.totalKg,
    totalUnit: p.totalUnit,
    totalNilaiSetor: p.totalNilaiSetor,
    totalPenarikan: p.totalPenarikan,
    totalPenjualan: p.totalPenjualan,
    totalSaldoCarryOver: p.totalSaldoCarryOver,
    ditutupOlehNama: p.ditutupOleh?.nama ?? null,
    jumlahSetoran: p._count.setorans,
  });

  const activeRow = toRow(
    allPeriodes.find((p) => p.id === activePeriode.id) ?? {
      ...activePeriode,
      ditutupOleh: null,
      _count: { setorans: setorAgg._count.id },
    }
  );
  const closedRows = allPeriodes.filter((p) => p.status === 'DITUTUP').map(toRow);
  const suggestedNext = suggestNextPeriode(
    activePeriode.kode,
    allPeriodes.map((p) => p.kode)
  );
  const estimasiNilaiStok = stokList.reduce(
    (acc, s) => acc + Math.round(s.stokTersedia * s.hargaBeli),
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
          <CalendarRange className="h-6 w-6 text-emerald-700" />
          Periode &amp; Tutup Buku
        </h1>
        <p className="text-sm text-muted-foreground">
          Kelola periode pencatatan setoran sampah tahunan &amp; lihat arsip riwayat periode sebelumnya.
        </p>
      </div>

      <PeriodeManager
        activePeriode={activeRow}
        closedPeriodes={closedRows}
        suggestedNext={suggestedNext}
        liveStats={{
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
        }}
      />
    </div>
  );
}
