// src/app/(admin)/setor/page.tsx
// Halaman Pencatatan Setor Sampah (1 Nota Multi-Item, Filter WIB, Pagination, Export)

import Link from 'next/link';
import { Prisma, StatusTransaksi } from '@prisma/client';
import { FileSpreadsheet, RotateCcw, Scale, Search } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { ensureActivePeriode } from '@/lib/periode';
import { getSessionUser } from '@/lib/rbac';
import { isSameWibDay, parseWibDateRange } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import PaginationBar from '@/components/features/PaginationBar';
import SetorManager from '@/components/features/SetorManager';

export const dynamic = 'force-dynamic';

export default async function SetorPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    from?: string;
    to?: string;
    status?: string;
    periodeId?: string;
    page?: string;
    baru?: string;
    nasabahId?: string;
  }>;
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
  const from = params.from ?? '';
  const to = params.to ?? '';
  const status = params.status ?? '';
  const periodeParam = params.periodeId ?? String(activePeriode.id);
  const parsedPeriodeId =
    periodeParam !== 'all' ? Number.parseInt(periodeParam, 10) : NaN;
  const rawPage = Number.parseInt(params.page ?? '1', 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit = 15;

  const where: Prisma.SetoranWhereInput = {};
  if (Number.isSafeInteger(parsedPeriodeId) && parsedPeriodeId > 0) {
    where.periodeId = parsedPeriodeId;
  }
  if (q) {
    where.OR = [
      { kodeNota: { contains: q, mode: 'insensitive' } },
      { nasabah: { nama: { contains: q, mode: 'insensitive' } } },
      { nasabah: { kodeNasabah: { contains: q, mode: 'insensitive' } } },
    ];
  }
  const range = parseWibDateRange(from, to);
  if (range) where.tanggal = range;
  if (status === 'AKTIF' || status === 'DIBATALKAN') {
    where.status = status as StatusTransaksi;
  }

  const [setoranList, total, nasabahOptions, katalogOptions] = await Promise.all([
    prisma.setoran.findMany({
      where,
      orderBy: { tanggal: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        nasabah: { select: { id: true, nama: true, kodeNasabah: true, rt: true, rw: true } },
        petugas: { select: { id: true, nama: true } },
        dibatalkanOleh: { select: { nama: true } },
        items: {
          include: { kategori: { select: { nama: true } } },
        },
      },
    }),
    prisma.setoran.count({ where }),
    prisma.nasabah.findMany({
      where: { aktif: true },
      orderBy: { nama: 'asc' },
      select: { id: true, kodeNasabah: true, nama: true },
    }),
    prisma.kategoriSampah.findMany({
      where: { aktif: true },
      orderBy: [{ kategori: 'asc' }, { nama: 'asc' }],
      select: { id: true, kode: true, kategori: true, nama: true, hargaBeli: true, satuan: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const exportQuery = new URLSearchParams({
    tipe: 'setor',
    format: 'xlsx',
    ...(periodeParam ? { periodeId: periodeParam } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    ...(q ? { q } : {}),
  }).toString();

  const initialNasabahId = params.nasabahId ? Number.parseInt(params.nasabahId, 10) || null : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <Scale className="h-6 w-6 text-emerald-700" />
            Pencatatan Setor Sampah
          </h1>
          <p className="text-sm text-muted-foreground">
            Input penimbangan multi-item dalam 1 nota/struk, pisah satuan Kg &amp; Buah, serta pembatalan aman.
          </p>
        </div>
        <Button asChild variant="outline">
          <a href={`/api/laporan/export?${exportQuery}`}>
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            <span>Ekspor Excel (.xlsx)</span>
          </a>
        </Button>
      </div>

      {/* Filter */}
      <Card>
        <CardContent className="pt-5">
          <search>
            <form method="GET" action="/setor" className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label htmlFor="q-setor" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Cari Nota / Warga
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="q-setor"
                    name="q"
                    type="search"
                    defaultValue={q}
                    placeholder="Kode nota atau nama warga..."
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="f-periode" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Periode
                </label>
                <select
                  id="f-periode"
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
                <label htmlFor="f-from" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Dari Tanggal
                </label>
                <Input id="f-from" name="from" type="date" defaultValue={from} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="f-to" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Sampai
                </label>
                <Input id="f-to" name="to" type="date" defaultValue={to} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="f-status" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Status
                </label>
                <select
                  id="f-status"
                  name="status"
                  defaultValue={status}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Semua Status</option>
                  <option value="AKTIF">Aktif</option>
                  <option value="DIBATALKAN">Dibatalkan</option>
                </select>
              </div>
              <div className="flex items-end gap-2 sm:col-span-1">
                <Button type="submit" className="flex-1">
                  Filter
                </Button>
                <Button asChild type="button" variant="outline" size="icon" title="Reset">
                  <Link href="/setor">
                    <RotateCcw className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </form>
          </search>
        </CardContent>
      </Card>

      {/* Tabel & Manager */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Riwayat Nota Setoran</CardTitle>
          <Badge variant="outline">Total: {total} Nota</Badge>
        </CardHeader>
        <CardContent>
          <SetorManager
            role={user?.role ?? 'PETUGAS'}
            offset={(page - 1) * limit}
            initialOpen={params.baru === '1'}
            initialNasabahId={initialNasabahId}
            nasabahOptions={nasabahOptions}
            katalogOptions={katalogOptions}
            setoranList={setoranList.map((s) => ({
              id: s.id,
              kodeNota: s.kodeNota,
              tanggal: s.tanggal.toISOString(),
              nasabahId: s.nasabahId,
              namaNasabah: s.nasabah.nama,
              kodeNasabah: s.nasabah.kodeNasabah,
              rt: s.nasabah.rt,
              rw: s.nasabah.rw,
              petugasId: s.petugasId,
              petugasNama: s.petugas.nama,
              metode: s.metode,
              totalKg: s.totalKg,
              totalUnit: s.totalUnit,
              totalRupiah: s.totalRupiah,
              status: s.status,
              alasanBatal: s.alasanBatal,
              dibatalkanOlehNama: s.dibatalkanOleh?.nama ?? null,
              canVoid:
                user?.role === 'ADMIN' ||
                (user?.role === 'PETUGAS' &&
                  s.petugasId === user.id &&
                  isSameWibDay(s.tanggal)),
              items: s.items.map((it) => ({
                id: it.id,
                namaKategori: it.kategori.nama,
                jumlah: it.jumlah,
                satuan: it.satuan,
                hargaSatuan: it.hargaSatuan,
                subtotalRupiah: it.subtotalRupiah,
              })),
            }))}
          />
          <PaginationBar
            basePath="/setor"
            page={page}
            totalPages={totalPages}
            totalItems={total}
            queryParams={{
              q: q || undefined,
              from: from || undefined,
              to: to || undefined,
              status: status || undefined,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
