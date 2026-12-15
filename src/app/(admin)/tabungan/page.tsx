// src/app/(admin)/tabungan/page.tsx
// Halaman Buku Tabungan Warga & Riwayat Penarikan (Kas Keluar)

import Link from 'next/link';
import { Banknote, FileSpreadsheet, PiggyBank, RotateCcw, Search, Wallet } from 'lucide-react';
import { Prisma, StatusTransaksi } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { ensureActivePeriode } from '@/lib/periode';
import { getSessionUser } from '@/lib/rbac';
import { formatRupiah } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import PaginationBar from '@/components/features/PaginationBar';
import TabunganManager from '@/components/features/TabunganManager';

export const dynamic = 'force-dynamic';

export default async function TabunganPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; periodeId?: string; page?: string }>;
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
  const q = params.q?.trim() ?? '';
  const status = params.status ?? '';
  const periodeParam = params.periodeId ?? String(activePeriode.id);
  const parsedPeriodeId =
    periodeParam !== 'all' ? Number.parseInt(periodeParam, 10) : NaN;
  const rawPage = Number.parseInt(params.page ?? '1', 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit = 15;

  const where: Prisma.PenarikanWhereInput = {};
  if (Number.isSafeInteger(parsedPeriodeId) && parsedPeriodeId > 0) {
    where.periodeId = parsedPeriodeId;
  }
  if (q) {
    where.OR = [
      { kodePenarikan: { contains: q, mode: 'insensitive' } },
      { nasabah: { nama: { contains: q, mode: 'insensitive' } } },
      { nasabah: { kodeNasabah: { contains: q, mode: 'insensitive' } } },
    ];
  }
  if (status === 'AKTIF' || status === 'DIBATALKAN') {
    where.status = status as StatusTransaksi;
  }

  const [penarikanList, total, sumSaldo, sumPenarikan, totalWarga, nasabahOptions] =
    await Promise.all([
      prisma.penarikan.findMany({
        where,
        orderBy: { tanggal: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          nasabah: { select: { nama: true, kodeNasabah: true } },
          petugas: { select: { nama: true } },
        },
      }),
      prisma.penarikan.count({ where }),
      prisma.nasabah.aggregate({ _sum: { saldo: true }, where: { aktif: true } }),
      prisma.penarikan.aggregate({
        _sum: { nominal: true },
        where: {
          status: 'AKTIF',
          ...(Number.isSafeInteger(parsedPeriodeId) && parsedPeriodeId > 0
            ? { periodeId: parsedPeriodeId }
            : {}),
        },
      }),
      prisma.nasabah.count({ where: { aktif: true } }),
      prisma.nasabah.findMany({
        where: { aktif: true },
        orderBy: { nama: 'asc' },
        select: { id: true, kodeNasabah: true, nama: true, saldo: true },
      }),
    ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <Wallet className="h-6 w-6 text-emerald-700" />
            Buku Tabungan Warga &amp; Pencairan
          </h1>
          <p className="text-sm text-muted-foreground">
            Rekap kewajiban saldo tabungan warga dan pencatatan pencairan tunai fisik.
          </p>
        </div>
        {user?.role === 'ADMIN' && (
          <Button asChild variant="outline">
            <a href={`/api/laporan/export?tipe=penarikan&format=xlsx&periodeId=${periodeParam}`}>
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
              <span>Ekspor Excel</span>
            </a>
          </Button>
        )}
      </div>

      {/* Ringkasan */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-l-4 border-l-emerald-600">
          <CardContent className="flex items-center justify-between pt-5">
            <div>
              <div className="text-xs font-bold uppercase text-muted-foreground">
                Total Saldo Warga Tersimpan
              </div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-700">
                {formatRupiah(sumSaldo._sum.saldo ?? 0)}
              </div>
              <div className="text-xs text-muted-foreground">Dari {totalWarga} warga aktif</div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <PiggyBank className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-rose-600">
          <CardContent className="flex items-center justify-between pt-5">
            <div>
              <div className="text-xs font-bold uppercase text-muted-foreground">
                Total Saldo Dicairkan (Aktif)
              </div>
              <div className="mt-1 text-2xl font-extrabold text-rose-700">
                {formatRupiah(sumPenarikan._sum.nominal ?? 0)}
              </div>
              <div className="text-xs text-muted-foreground">Total {total} catatan penarikan</div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
              <Banknote className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <Card>
        <CardContent className="pt-5">
          <search>
            <form method="GET" action="/tabungan" className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <label htmlFor="q-wdr" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Cari Kode / Nama Warga
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="q-wdr"
                    name="q"
                    type="search"
                    defaultValue={q}
                    placeholder="WDR-... atau nama warga..."
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="per-wdr" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Periode
                </label>
                <select
                  id="per-wdr"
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
              <div className="sm:col-span-2">
                <label htmlFor="st-wdr" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Status
                </label>
                <select
                  id="st-wdr"
                  name="status"
                  defaultValue={status}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Semua Status</option>
                  <option value="AKTIF">Aktif</option>
                  <option value="DIBATALKAN">Dibatalkan</option>
                </select>
              </div>
              <div className="flex items-end gap-2 sm:col-span-3">
                <Button type="submit" className="flex-1">
                  Cari
                </Button>
                <Button asChild type="button" variant="outline" size="icon">
                  <Link href="/tabungan">
                    <RotateCcw className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </form>
          </search>
        </CardContent>
      </Card>

      {/* Tabel */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Riwayat Pencairan Saldo (Kas Keluar)</CardTitle>
          <Badge variant="outline">Total: {total} Transaksi</Badge>
        </CardHeader>
        <CardContent>
          <TabunganManager
            role={user?.role ?? 'PETUGAS'}
            offset={(page - 1) * limit}
            nasabahOptions={nasabahOptions}
            penarikanList={penarikanList.map((p) => ({
              id: p.id,
              kodePenarikan: p.kodePenarikan,
              tanggal: p.tanggal.toISOString(),
              namaNasabah: p.nasabah.nama,
              kodeNasabah: p.nasabah.kodeNasabah,
              petugasNama: p.petugas.nama,
              nominal: p.nominal,
              catatan: p.catatan,
              status: p.status,
              alasanBatal: p.alasanBatal,
            }))}
          />
          <PaginationBar
            basePath="/tabungan"
            page={page}
            totalPages={totalPages}
            totalItems={total}
            queryParams={{ q: q || undefined, status: status || undefined }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
