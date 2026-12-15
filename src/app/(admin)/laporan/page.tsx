// src/app/(admin)/laporan/page.tsx
// Halaman Rekapitulasi Keuangan Kas & Pusat Ekspor Excel (.xlsx) / CSV Aman (khusus ADMIN)

import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Download,
  FileSpreadsheet,
  Package,
  PiggyBank,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { ensureActivePeriode } from '@/lib/periode';
import { getSessionUser } from '@/lib/rbac';
import { formatAngka, formatRupiah, parseWibDateRange } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export const dynamic = 'force-dynamic';

export default async function LaporanPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; periodeId?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.role !== 'ADMIN') redirect('/dashboard');

  const [activePeriode, allPeriodes] = await Promise.all([
    ensureActivePeriode(),
    prisma.periode.findMany({
      orderBy: [{ tanggalMulai: 'desc' }, { id: 'desc' }],
      select: { id: true, kode: true, nama: true, status: true },
    }),
  ]);

  const params = await searchParams;
  const from = params.from ?? '';
  const to = params.to ?? '';
  const periodeParam = params.periodeId ?? String(activePeriode.id);
  const parsedPeriodeId =
    periodeParam !== 'all' ? Number.parseInt(periodeParam, 10) : NaN;
  const periodeFilter =
    Number.isSafeInteger(parsedPeriodeId) && parsedPeriodeId > 0
      ? { periodeId: parsedPeriodeId }
      : {};

  const range = parseWibDateRange(from, to);
  const dateFilter = range ? { tanggal: range } : {};

  const [setorTabungan, setorTunai, penarikanAktif, penjualanHilir, kewajibanSaldo, stokGudang] =
    await Promise.all([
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
        select: { stokTersedia: true, hargaBeli: true },
      }),
    ]);

  const kasMasuk = penjualanHilir._sum.totalPendapatan ?? 0;
  const keluarTunai = setorTunai._sum.totalRupiah ?? 0;
  const keluarPenarikan = penarikanAktif._sum.nominal ?? 0;
  const totalKasKeluar = keluarTunai + keluarPenarikan;
  const arusKasBersih = kasMasuk - totalKasKeluar;
  const nilaiStok = stokGudang.reduce(
    (acc, s) => acc + Math.round(s.stokTersedia * s.hargaBeli),
    0
  );

  const periodQs = (tipe: string, format: 'xlsx' | 'csv') =>
    `/api/laporan/export?${new URLSearchParams({
      tipe,
      format,
      ...(periodeParam ? { periodeId: periodeParam } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    }).toString()}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
          <BarChart3 className="h-6 w-6 text-emerald-700" />
          Laporan Keuangan Kas &amp; Ekspor
        </h1>
        <p className="text-sm text-muted-foreground">
          Rekap arus kas hulu–hilir Bank Sampah serta unduh laporan Excel (.xlsx) dan CSV aman.
        </p>
      </div>

      {/* Filter Periode */}
      <Card>
        <CardContent className="pt-5">
          <search>
            <form method="GET" action="/laporan" className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label htmlFor="lap-periode" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Periode Buku
                </label>
                <select
                  id="lap-periode"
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
              <div className="sm:col-span-3">
                <label htmlFor="lap-from" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Dari Tanggal (WIB)
                </label>
                <Input id="lap-from" name="from" type="date" defaultValue={from} />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="lap-to" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Sampai Tanggal (WIB)
                </label>
                <Input id="lap-to" name="to" type="date" defaultValue={to} />
              </div>
              <div className="flex items-end gap-2 sm:col-span-3">
                <Button type="submit" className="flex-1">
                  Terapkan Periode
                </Button>
                <Button asChild type="button" variant="outline" size="icon" title="Reset periode">
                  <Link href="/laporan">
                    <RotateCcw className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </form>
          </search>
        </CardContent>
      </Card>

      {/* Kartu Ringkasan Arus Kas */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-l-4 border-l-emerald-600">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-muted-foreground">
              <span>Kas Masuk (Pengepul)</span>
              <ArrowUpRight className="h-4 w-4 text-emerald-700" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-emerald-700">
              + {formatRupiah(kasMasuk)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {penjualanHilir._count.id} transaksi penjualan •{' '}
              {formatAngka(penjualanHilir._sum.totalKg ?? 0, 1)} Kg
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-rose-600">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-muted-foreground">
              <span>Total Kas Keluar</span>
              <ArrowDownRight className="h-4 w-4 text-rose-700" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-rose-700">
              - {formatRupiah(totalKasKeluar)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Setor Tunai: {formatRupiah(keluarTunai)} • Penarikan: {formatRupiah(keluarPenarikan)}
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-sky-600">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-muted-foreground">
              <span>Arus Kas Bersih Periode</span>
              <Wallet className="h-4 w-4 text-sky-700" />
            </div>
            <div
              className={`mt-1.5 text-2xl font-extrabold ${
                arusKasBersih >= 0 ? 'text-sky-700' : 'text-rose-700'
              }`}
            >
              {formatRupiah(arusKasBersih)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Setoran masuk tabungan: {formatRupiah(setorTabungan._sum.totalRupiah ?? 0)}
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-muted-foreground">
              <span>Kewajiban Saldo &amp; Aset Stok</span>
              <PiggyBank className="h-4 w-4 text-amber-700" />
            </div>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
              {formatRupiah(kewajibanSaldo._sum.saldo ?? 0)}
            </div>
            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <Package className="h-3.5 w-3.5" />
              <span>Est. aset stok gudang: {formatRupiah(nilaiStok)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pusat Ekspor Laporan */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-emerald-700" />
            Pusat Ekspor Laporan (Terfilter Periode)
          </CardTitle>
          <CardDescription>
            Unduh data pembukuan dalam format Excel (.xlsx via ExcelJS) atau CSV aman anti formula injection.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                tipe: 'setor',
                judul: 'Laporan Setoran Sampah',
                desc: 'Rincian seluruh nota & item setoran warga (Kg/Buah, metode, status, petugas).',
              },
              {
                tipe: 'penarikan',
                judul: 'Laporan Penarikan Saldo',
                desc: 'Rekap seluruh pencairan saldo tabungan warga beserta catatan & status void.',
              },
              {
                tipe: 'penjualan',
                judul: 'Laporan Penjualan Pengepul',
                desc: 'Rekap pemasukan kas dari penjualan sampah ke pengepul / BSI.',
              },
            ].map((item) => (
              <div
                key={item.tipe}
                className="flex flex-col justify-between gap-4 rounded-xl border bg-slate-50/70 p-4"
              >
                <div>
                  <div className="font-bold text-slate-900">{item.judul}</div>
                  <p className="mt-1 text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <div className="flex gap-2">
                  <Button asChild size="sm" className="flex-1">
                    <a href={periodQs(item.tipe, 'xlsx')}>
                      <FileSpreadsheet className="h-4 w-4" />
                      <span>Excel</span>
                    </a>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="flex-1">
                    <a href={periodQs(item.tipe, 'csv')}>
                      <Download className="h-4 w-4" />
                      <span>CSV</span>
                    </a>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
