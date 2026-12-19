// src/app/(admin)/katalog/page.tsx
// Halaman Master Katalog Harga Sampah & Stok Gudang

import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { Info, RotateCcw, Search, Tags } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/rbac';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import KatalogManager from '@/components/features/KatalogManager';

export const dynamic = 'force-dynamic';

export default async function KatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kategori?: string; semua?: string }>;
}) {
  const user = await getSessionUser();
  const params = await searchParams;
  const q = params.q?.trim() ?? '';
  const kategori = params.kategori?.trim() ?? '';
  const showAll = params.semua === '1';

  const where: Prisma.KategoriSampahWhereInput = {};
  if (!showAll) where.aktif = true;
  if (q) {
    where.OR = [
      { nama: { contains: q, mode: 'insensitive' } },
      { kode: { contains: q, mode: 'insensitive' } },
      { kategori: { contains: q, mode: 'insensitive' } },
    ];
  }
  if (kategori) where.kategori = { equals: kategori, mode: 'insensitive' };

  const [katalogList, allKategori] = await Promise.all([
    prisma.kategoriSampah.findMany({
      where,
      orderBy: [{ aktif: 'desc' }, { kategori: 'asc' }, { nama: 'asc' }],
    }),
    prisma.kategoriSampah.findMany({
      select: { kategori: true },
      distinct: ['kategori'],
      orderBy: { kategori: 'asc' },
    }),
  ]);

  const toggleShowAllParams = new URLSearchParams();
  if (q) toggleShowAllParams.set('q', q);
  if (kategori) toggleShowAllParams.set('kategori', kategori);
  if (!showAll) toggleShowAllParams.set('semua', '1');
  const toggleShowAllHref = toggleShowAllParams.toString()
    ? `/katalog?${toggleShowAllParams.toString()}`
    : '/katalog';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
          <Tags className="h-6 w-6 text-emerald-700" />
          Master Katalog Harga &amp; Stok Sampah
        </h1>
        <p className="text-sm text-muted-foreground">
          Referensi harga standar BSI (beli warga &amp; jual pengepul) dan pemantauan stok terkumpul.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
        <div>
          <strong>Referensi Standar BSI (Bank Sampah Induk) Surabaya</strong> — menampilkan{' '}
          <strong>{katalogList.length}</strong> jenis sampah. Harga hanya dapat diubah oleh Admin.
        </div>
      </div>

      {/* Filter */}
      <Card>
        <CardContent className="pt-5">
          <search>
            <form method="GET" action="/katalog" className="grid gap-3 sm:grid-cols-12">
              {showAll && <input type="hidden" name="semua" value="1" />}
              <div className="sm:col-span-5">
                <label htmlFor="q-kat" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Cari Jenis Sampah
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="q-kat"
                    name="q"
                    type="search"
                    defaultValue={q}
                    placeholder="Cari kode, nama, atau kategori..."
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="f-kat" className="mb-1.5 block text-xs font-bold text-slate-600">
                  Kategori
                </label>
                <select
                  id="f-kat"
                  name="kategori"
                  defaultValue={kategori}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Semua Kategori</option>
                  {allKategori.map((k) => (
                    <option key={k.kategori} value={k.kategori}>
                      {k.kategori}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-2 sm:col-span-3">
                <Button type="submit" className="flex-1">
                  Filter
                </Button>
                <Button asChild type="button" variant="outline" size="icon" title="Reset">
                  <Link href="/katalog">
                    <RotateCcw className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </form>
          </search>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>Daftar Harga &amp; Stok Gudang</CardTitle>
          <div className="flex items-center gap-2">
            <Link
              href={toggleShowAllHref}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              {showAll ? 'Sembunyikan Nonaktif' : 'Tampilkan Termasuk Nonaktif'}
            </Link>
            <Badge variant="outline">{katalogList.length} Jenis</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <KatalogManager items={katalogList} role={user?.role ?? 'PETUGAS'} />
        </CardContent>
      </Card>
    </div>
  );
}
