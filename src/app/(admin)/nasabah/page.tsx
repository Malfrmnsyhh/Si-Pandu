// src/app/(admin)/nasabah/page.tsx
// Halaman Data Warga / Nasabah PKK (Server Component + Pagination)

import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { RotateCcw, Search, Users } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/rbac';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import NasabahManager from '@/components/features/NasabahManager';
import PaginationBar from '@/components/features/PaginationBar';

export const dynamic = 'force-dynamic';

export default async function NasabahPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const user = await getSessionUser();
  const params = await searchParams;
  const q = params.q?.trim() ?? '';
  const status = params.status ?? 'aktif';
  const rawPage = Number.parseInt(params.page ?? '1', 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit = 20;

  const where: Prisma.NasabahWhereInput = {};
  if (status === 'aktif') where.aktif = true;
  else if (status === 'nonaktif') where.aktif = false;

  if (q) {
    where.OR = [
      { nama: { contains: q, mode: 'insensitive' } },
      { kodeNasabah: { contains: q, mode: 'insensitive' } },
      { noHp: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [nasabahList, total] = await Promise.all([
    prisma.nasabah.findMany({
      where,
      orderBy: [{ aktif: 'desc' }, { nama: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: { select: { username: true, email: true } },
      },
    }),
    prisma.nasabah.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
          <Users className="h-6 w-6 text-emerald-700" />
          Data Warga / Nasabah PKK
        </h1>
        <p className="text-sm text-muted-foreground">
          Kelola profil warga, akun portal mandiri, akumulasi sampah, dan pencairan saldo tabungan.
        </p>
      </div>

      {/* Filter */}
      <Card>
        <CardContent className="pt-5">
          <search>
            <form method="GET" action="/nasabah" className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <label htmlFor="q-nasabah" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Pencarian Warga
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="q-nasabah"
                    name="q"
                    type="search"
                    defaultValue={q}
                    placeholder="Cari nama, kode warga (W-001), atau nomor HP..."
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="st-nasabah" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Status
                </label>
                <select
                  id="st-nasabah"
                  name="status"
                  defaultValue={status}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="aktif">Warga Aktif</option>
                  <option value="semua">Semua Status</option>
                  <option value="nonaktif">Nonaktif</option>
                </select>
              </div>
              <div className="flex items-end gap-2 sm:col-span-3">
                <Button type="submit" className="flex-1">
                  <Search className="h-4 w-4" />
                  <span>Cari</span>
                </Button>
                <Button asChild type="button" variant="outline" size="icon" title="Reset filter">
                  <Link href="/nasabah">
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
          <CardTitle>Daftar Nasabah</CardTitle>
          <Badge variant="outline">Total: {total} Warga</Badge>
        </CardHeader>
        <CardContent>
          <NasabahManager
            role={user?.role ?? 'PETUGAS'}
            offset={(page - 1) * limit}
            nasabahList={nasabahList.map((n) => ({
              id: n.id,
              kodeNasabah: n.kodeNasabah,
              nama: n.nama,
              nik: n.nik,
              noHp: n.noHp,
              rt: n.rt,
              rw: n.rw,
              saldo: n.saldo,
              totalSampahKg: n.totalSampahKg,
              totalSampahUnit: n.totalSampahUnit,
              aktif: n.aktif,
              usernameAkun: n.user?.username ?? null,
              emailAkun: n.user?.email ?? null,
            }))}
          />
          <PaginationBar
            basePath="/nasabah"
            page={page}
            totalPages={totalPages}
            totalItems={total}
            queryParams={{ q: q || undefined, status: status !== 'aktif' ? status : undefined }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
