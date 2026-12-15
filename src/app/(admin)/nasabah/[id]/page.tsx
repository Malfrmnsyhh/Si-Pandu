// src/app/(admin)/nasabah/[id]/page.tsx
// Halaman Detail Nasabah (Saldo, Akumulasi Kg & Buah, Riwayat Setoran & Penarikan)

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarRange, Package, Phone, Scale, User as UserIcon, Wallet } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { ensureActivePeriode } from '@/lib/periode';
import { formatAngka, formatNoHpWa, formatRupiah, formatTanggalPendek } from '@/lib/utils';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const dynamic = 'force-dynamic';

export default async function NasabahDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = Number.parseInt(rawId, 10);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();

  const [activePeriode, nasabah] = await Promise.all([
    ensureActivePeriode(),
    prisma.nasabah.findUnique({
      where: { id },
      include: {
        user: { select: { username: true, email: true, emailVerifiedAt: true, aktif: true } },
        setoran: {
          orderBy: { tanggal: 'desc' },
          take: 30,
          include: {
            petugas: { select: { nama: true } },
            items: { include: { kategori: { select: { nama: true } } } },
          },
        },
        penarikan: {
          orderBy: { tanggal: 'desc' },
          take: 30,
          include: { petugas: { select: { nama: true } } },
        },
        ringkasanPeriode: {
          orderBy: { periodeId: 'desc' },
          include: {
            periode: { select: { nama: true, kode: true, tanggalMulai: true, tanggalSelesai: true } },
          },
        },
      },
    }),
  ]);

  if (!nasabah) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1">
            <Link href="/nasabah">
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Data Warga</span>
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900">{nasabah.nama}</h1>
            <Badge variant="outline" className="font-mono">
              {nasabah.kodeNasabah}
            </Badge>
            <Badge variant={nasabah.aktif ? 'success' : 'destructive'}>
              {nasabah.aktif ? 'Aktif' : 'Nonaktif'}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {[
              nasabah.rt ? `RT ${nasabah.rt}` : null,
              nasabah.rw ? `RW ${nasabah.rw}` : null,
              nasabah.nik ? `NIK: ${nasabah.nik}` : null,
            ]
              .filter(Boolean)
              .join(' • ') || 'Alamat belum dilengkapi'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {nasabah.noHp && (
            <Button asChild variant="outline">
              <a
                href={`https://wa.me/${formatNoHpWa(nasabah.noHp)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Phone className="h-4 w-4 text-emerald-700" />
                <span>WhatsApp</span>
              </a>
            </Button>
          )}
          <Button asChild>
            <Link href={`/setor?baru=1&nasabahId=${nasabah.id}`}>Input Setor Sampah</Link>
          </Button>
        </div>
      </div>

      {/* Ringkasan KPI */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between pt-5">
            <div>
              <div className="text-xs font-bold uppercase text-muted-foreground">Saldo Tabungan</div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-700">
                {formatRupiah(nasabah.saldo)}
              </div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Wallet className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-5">
            <div>
              <div className="text-xs font-bold uppercase text-muted-foreground">
                Sampah ({activePeriode.nama})
              </div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {formatAngka(nasabah.totalSampahKg, 2)} Kg
              </div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Scale className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-5">
            <div>
              <div className="text-xs font-bold uppercase text-muted-foreground">
                Buah ({activePeriode.nama})
              </div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {formatAngka(nasabah.totalSampahUnit, 1)} Buah
              </div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Package className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between pt-5">
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase text-muted-foreground">Akun Portal</div>
              <div className="mt-1 truncate text-base font-bold text-slate-900">
                {nasabah.user ? nasabah.user.username : 'Belum dibuat'}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {nasabah.user?.email || 'Email belum diatur'}
              </div>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <UserIcon className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Arsip Capaian per Periode (jika pernah tutup periode) */}
      {nasabah.ringkasanPeriode.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarRange className="h-4 w-4 text-emerald-700" />
              Arsip Capaian Periode Sebelumnya
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table wrapperLabel="Arsip periode warga">
              <TableHeader>
                <TableRow>
                  <TableHead>Periode</TableHead>
                  <TableHead>Total Setoran</TableHead>
                  <TableHead>Nilai Setor</TableHead>
                  <TableHead>Penarikan</TableHead>
                  <TableHead>Saldo Akhir (Dibawa)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {nasabah.ringkasanPeriode.map((rp) => (
                  <TableRow key={rp.id}>
                    <TableCell className="font-semibold">
                      {rp.periode.nama}{' '}
                      <span className="font-mono text-xs text-muted-foreground">
                        ({rp.periode.kode})
                      </span>
                    </TableCell>
                    <TableCell className="text-xs font-semibold">
                      {formatAngka(rp.totalSampahKg, 2)} Kg
                      {rp.totalSampahUnit > 0
                        ? ` + ${formatAngka(rp.totalSampahUnit, 1)} Buah`
                        : ''}
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-sky-700">
                      {formatRupiah(rp.totalNilaiSetor)}
                    </TableCell>
                    <TableCell className="text-xs text-rose-700">
                      {formatRupiah(rp.totalPenarikan)}
                    </TableCell>
                    <TableCell className="font-bold text-emerald-700">
                      {formatRupiah(rp.saldoAkhir)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Tabs Riwayat */}
      <Tabs defaultValue="setoran">
        <TabsList>
          <TabsTrigger value="setoran">Riwayat Setoran ({nasabah.setoran.length})</TabsTrigger>
          <TabsTrigger value="penarikan">Riwayat Penarikan ({nasabah.penarikan.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="setoran">
          <Card>
            <CardHeader>
              <CardTitle>30 Nota Setoran Terakhir</CardTitle>
            </CardHeader>
            <CardContent>
              <Table wrapperLabel="Riwayat setoran nasabah">
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Nota / Waktu</TableHead>
                    <TableHead>Rincian Item</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Metode &amp; Status</TableHead>
                    <TableHead>Petugas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {nasabah.setoran.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                        Belum ada riwayat setoran.
                      </TableCell>
                    </TableRow>
                  ) : (
                    nasabah.setoran.map((s) => (
                      <TableRow key={s.id} className={s.status === 'DIBATALKAN' ? 'opacity-60' : undefined}>
                        <TableCell>
                          <div className="font-mono text-xs font-bold">{s.kodeNota}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatTanggalPendek(s.tanggal)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <ul className="space-y-0.5 text-xs">
                            {s.items.map((it) => (
                              <li key={it.id}>
                                {it.kategori.nama} —{' '}
                                <strong>
                                  {formatAngka(it.jumlah, 2)} {it.satuan}
                                </strong>
                              </li>
                            ))}
                          </ul>
                        </TableCell>
                        <TableCell className="font-bold text-emerald-700">
                          {formatRupiah(s.totalRupiah)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            <Badge variant={s.metode === 'TABUNGAN' ? 'success' : 'info'}>
                              {s.metode === 'TABUNGAN' ? 'Tabungan' : 'Tunai'}
                            </Badge>
                            {s.status === 'DIBATALKAN' && (
                              <Badge variant="destructive">Dibatalkan</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {s.petugas.nama}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="penarikan">
          <Card>
            <CardHeader>
              <CardTitle>30 Penarikan Saldo Terakhir</CardTitle>
            </CardHeader>
            <CardContent>
              <Table wrapperLabel="Riwayat penarikan saldo nasabah">
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode / Waktu</TableHead>
                    <TableHead>Nominal</TableHead>
                    <TableHead>Catatan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Petugas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {nasabah.penarikan.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                        Belum ada riwayat penarikan saldo.
                      </TableCell>
                    </TableRow>
                  ) : (
                    nasabah.penarikan.map((p) => (
                      <TableRow key={p.id} className={p.status === 'DIBATALKAN' ? 'opacity-60' : undefined}>
                        <TableCell>
                          <div className="font-mono text-xs font-bold">{p.kodePenarikan}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatTanggalPendek(p.tanggal)}
                          </div>
                        </TableCell>
                        <TableCell className="font-bold text-rose-700">
                          - {formatRupiah(p.nominal)}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600">
                          {p.catatan || 'Penarikan tunai'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={p.status === 'AKTIF' ? 'success' : 'destructive'}>
                            {p.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {p.petugas.nama}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
