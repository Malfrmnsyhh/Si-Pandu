// src/app/(admin)/dashboard/page.tsx
// Halaman Dashboard Utama v2 — Server Component (Tailwind + shadcn/ui)

import Link from 'next/link';
import {
  ArrowRight,
  CalendarRange,
  Clock,
  Coins,
  PiggyBank,
  PlusCircle,
  Recycle,
  Scale,
  Truck,
  Users,
} from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { ensureActivePeriode } from '@/lib/periode';
import { getSessionUser } from '@/lib/rbac';
import { formatAngka, formatRupiah, formatTanggalPendek, getWibStartOfMonth } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import DashboardCharts from '@/components/DashboardCharts';

export const dynamic = 'force-dynamic';

async function getDashboardData() {
  const activePeriode = await ensureActivePeriode();
  const startOfMonth = getWibStartOfMonth();

  const [
    totalNasabah,
    aggNasabah,
    nilaiSetorBulanIni,
    kasMasukBulanIni,
    notaTerbaru,
    tren7Hari,
    distribusiKategori,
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
    prisma.setoran.findMany({
      take: 5,
      where: { status: 'AKTIF', periodeId: activePeriode.id },
      orderBy: { tanggal: 'desc' },
      include: {
        nasabah: { select: { nama: true, kodeNasabah: true } },
        items: { include: { kategori: { select: { nama: true } } } },
      },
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
  ]);

  return {
    activePeriode,
    totalNasabah,
    totalSampahKg: aggNasabah._sum.totalSampahKg ?? 0,
    totalSampahUnit: aggNasabah._sum.totalSampahUnit ?? 0,
    totalSaldoWarga: aggNasabah._sum.saldo ?? 0,
    nilaiSetorBulanIni: nilaiSetorBulanIni._sum.totalRupiah ?? 0,
    kasMasukBulanIni: kasMasukBulanIni._sum.totalPendapatan ?? 0,
    notaTerbaru,
    tren7Hari: tren7Hari.map((t) => ({
      tanggal: t.tanggal,
      totalBerat: Number(t.totalKg),
      totalNilai: Number(t.totalNilai),
    })),
    distribusiKategori: distribusiKategori.map((d) => ({
      kategori: d.kategori,
      totalBerat: Number(d.totalKg),
    })),
  };
}

export default async function DashboardPage() {
  const [user, data] = await Promise.all([getSessionUser(), getDashboardData()]);

  const kpiCards = [
    {
      label: `Sampah Terkumpul (${data.activePeriode.nama})`,
      value: `${formatAngka(data.totalSampahKg, 1)} Kg`,
      sub:
        data.totalSampahUnit > 0
          ? `+ ${formatAngka(data.totalSampahUnit, 0)} buah satuan`
          : 'Akumulasi berat bersih',
      icon: Scale,
      badgeBg: 'bg-emerald-100 text-emerald-700',
    },
    {
      label: 'Tabungan Warga',
      value: formatRupiah(data.totalSaldoWarga),
      sub: `Kewajiban ${data.totalNasabah} warga aktif`,
      icon: PiggyBank,
      badgeBg: 'bg-sky-100 text-sky-700',
    },
    {
      label: 'Setoran Bulan Ini',
      value: formatRupiah(data.nilaiSetorBulanIni),
      sub: 'Total nilai setoran warga',
      icon: Coins,
      badgeBg: 'bg-amber-100 text-amber-800',
    },
    {
      label: 'Kas Pengepul Bulan Ini',
      value: formatRupiah(data.kasMasukBulanIni),
      sub: 'Pemasukan penjualan hilir',
      icon: Truck,
      badgeBg: 'bg-violet-100 text-violet-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Banner Sambutan */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-5 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
            <Recycle className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 sm:text-xl">
              Selamat Datang, {user?.nama ?? 'Pengurus'}!
            </h1>
            <p className="text-sm text-slate-600">
              {data.totalNasabah === 0
                ? 'Mulai dengan mendaftarkan warga dan mencatat setoran sampah pertama.'
                : `${data.totalNasabah} warga aktif terdaftar dengan total ${formatAngka(data.totalSampahKg, 1)} Kg sampah terkumpul (${data.activePeriode.nama}).`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="success" className="gap-1.5 px-3 py-1">
            <CalendarRange className="h-3.5 w-3.5" />
            <span>{data.activePeriode.nama}</span>
          </Badge>
          <Button asChild size="sm">
            <Link href="/setor?baru=1">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Input Setor</span>
            </Link>
          </Button>
          {user?.role === 'ADMIN' && (
            <Button asChild size="sm" variant="outline">
              <Link href="/periode">Kelola Periode</Link>
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label} className="transition-shadow hover:shadow-md">
              <CardContent className="flex items-start justify-between gap-3 pt-5">
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {c.label}
                  </div>
                  <div className="mt-1.5 truncate text-2xl font-extrabold text-slate-900">
                    {c.value}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{c.sub}</div>
                </div>
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${c.badgeBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Grafik */}
      <DashboardCharts
        tren7Hari={data.tren7Hari}
        distribusiKategori={data.distribusiKategori}
      />

      {/* 5 Nota Setoran Terbaru */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-emerald-700" />
            5 Nota Setoran Terbaru
          </CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/setor">
              <span>Lihat Semua</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          <Table wrapperLabel="5 nota setoran terbaru">
            <TableHeader>
              <TableRow>
                <TableHead>Kode Nota / Waktu</TableHead>
                <TableHead>Warga</TableHead>
                <TableHead>Ringkasan Item</TableHead>
                <TableHead>Fisik</TableHead>
                <TableHead>Total Nilai</TableHead>
                <TableHead>Metode</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.notaTerbaru.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    <Users className="mx-auto mb-2 h-8 w-8 opacity-30" />
                    Belum ada nota setoran. Klik tombol <strong>Input Setor Sampah</strong> untuk memulai.
                  </TableCell>
                </TableRow>
              ) : (
                data.notaTerbaru.map((n) => (
                  <TableRow key={n.id}>
                    <TableCell>
                      <div className="font-mono text-xs font-bold text-emerald-800">{n.kodeNota}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatTanggalPendek(n.tanggal)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-slate-900">{n.nasabah.nama}</div>
                      <div className="text-xs text-muted-foreground">{n.nasabah.kodeNasabah}</div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {n.items.slice(0, 2).map((it) => it.kategori.nama).join(', ')}
                      {n.items.length > 2 ? ` (+${n.items.length - 2} lainnya)` : ''}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs font-bold text-emerald-700">
                      {n.totalKg > 0 && <div>{formatAngka(n.totalKg, 2)} Kg</div>}
                      {n.totalUnit > 0 && <div>{formatAngka(n.totalUnit, 1)} Buah</div>}
                    </TableCell>
                    <TableCell className="font-bold text-slate-900">
                      {formatRupiah(n.totalRupiah)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={n.metode === 'TABUNGAN' ? 'success' : 'info'}>
                        {n.metode === 'TABUNGAN' ? 'Tabungan' : 'Tunai'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
