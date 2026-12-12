'use client';
// src/components/features/PublicKatalogShowcase.tsx
// Pencarian & filter interaktif katalog harga sampah publik (live dari DB) + transisi AnimatePresence cepat (0.2s)

import { useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Tags } from 'lucide-react';
import { formatRupiah, isSatuanKg } from '@/lib/utils';
import { FadeIn, SMOOTH_EASE, TapScale } from '@/components/motion/MotionPrimitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export interface PublicKatalogItem {
  id: number;
  kode: string;
  kategori: string;
  nama: string;
  hargaBeli: number;
  satuan: string;
  deskripsi: string | null;
}

interface Props {
  items: PublicKatalogItem[];
}

export default function PublicKatalogShowcase({ items }: Props) {
  const [query, setQuery] = useState('');
  const [selectedKategori, setSelectedKategori] = useState<string>('SEMUA');
  const [showAll, setShowAll] = useState(false);

  const categories = useMemo(() => {
    const set = new Set(items.map((i) => i.kategori));
    return ['SEMUA', ...Array.from(set).sort()];
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchKat = selectedKategori === 'SEMUA' || item.kategori === selectedKategori;
      if (!matchKat) return false;
      if (!q) return true;
      return (
        item.nama.toLowerCase().includes(q) ||
        item.kategori.toLowerCase().includes(q) ||
        item.kode.toLowerCase().includes(q) ||
        (item.deskripsi?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, query, selectedKategori]);

  const isFiltering = Boolean(query.trim()) || selectedKategori !== 'SEMUA';
  const displayed = showAll || isFiltering ? filtered : filtered.slice(0, 7);
  const filterKey = `${selectedKategori}:${query.trim().toLowerCase()}:${showAll ? 'all' : 'top'}`;

  return (
    <FadeIn direction="up" distance={18}>
      <div className="rounded-3xl border border-baltic-blue-900 bg-white p-5 shadow-sm sm:p-6">
        {/* Search & Count */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-baltic-blue-500"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari jenis sampah (kardus, PET, jelantah...)"
              aria-label="Cari jenis sampah pada katalog harga publik"
              className="h-10 rounded-full border-baltic-blue-900 bg-tea-green-900/50 pl-10 text-sm text-baltic-blue-100 placeholder:text-baltic-blue-500/70 focus-visible:ring-tropical-teal-500"
            />
          </div>
          <div className="text-xs font-semibold text-baltic-blue-500">
            Menampilkan <strong className="text-baltic-blue-100">{displayed.length}</strong> dari{' '}
            <strong className="text-baltic-blue-100">{filtered.length}</strong> jenis
          </div>
        </div>

        {/* Category Filter Chips */}
        <div
          className="mt-3 flex flex-wrap gap-1.5"
          role="group"
          aria-label="Filter kategori sampah"
        >
          {categories.map((cat) => {
            const active = selectedKategori === cat;
            return (
              <motion.button
                key={cat}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setSelectedKategori(cat)}
                aria-pressed={active}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tropical-teal-500 ${
                  active
                    ? 'border-baltic-blue-500 bg-baltic-blue-500 text-white shadow-sm'
                    : 'border-baltic-blue-900 bg-white text-baltic-blue-300 hover:bg-tea-green-900'
                }`}
              >
                {cat === 'SEMUA' ? `Semua (${items.length})` : cat}
              </motion.button>
            );
          })}
        </div>

        {/* Animated Results Container (0.2s crisp fade transition) */}
        <AnimatePresence mode="wait" initial={false}>
          {displayed.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: SMOOTH_EASE }}
              className="mt-5 rounded-2xl border border-dashed border-baltic-blue-900 bg-tea-green-900/40 py-10 text-center text-sm text-baltic-blue-300"
            >
              <Tags className="mx-auto mb-2 h-8 w-8 text-baltic-blue-500/40" />
              Tidak ditemukan jenis sampah yang cocok dengan &ldquo;{query}&rdquo;.
            </motion.div>
          ) : (
            <motion.div
              key={filterKey}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: SMOOTH_EASE }}
            >
              {/* Desktop Table */}
              <div className="mt-5 hidden overflow-hidden rounded-2xl border border-tea-green-800 sm:block">
                <div className="max-h-[460px] overflow-y-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-tea-green-900 text-[11px] font-bold uppercase tracking-wider text-baltic-blue-500">
                      <tr>
                        <th className="px-4 py-3">Jenis Sampah</th>
                        <th className="px-3 py-3">Kategori</th>
                        <th className="px-3 py-3">Satuan</th>
                        <th className="px-4 py-3 text-right">Harga Beli</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-tea-green-800 bg-white">
                      {displayed.map((item) => {
                        const kg = isSatuanKg(item.satuan);
                        return (
                          <tr
                            key={item.id}
                            className="transition-colors hover:bg-tea-green-900/50"
                          >
                            <td className="px-4 py-3">
                              <div className="font-semibold text-baltic-blue-100">{item.nama}</div>
                              {item.deskripsi && (
                                <div className="mt-0.5 line-clamp-1 text-xs text-baltic-blue-300/80">
                                  {item.deskripsi}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-3 text-xs font-medium text-baltic-blue-300">
                              {item.kategori}
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  kg
                                    ? 'bg-light-green-800 text-light-green-100'
                                    : 'bg-tropical-teal-900 text-tropical-teal-200'
                                }`}
                              >
                                {item.satuan}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-baltic-blue-100">
                              {formatRupiah(item.hargaBeli)}{' '}
                              <span className="text-xs font-medium text-baltic-blue-300">
                                / {item.satuan}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Compact List (zero overflow at 390px) */}
              <div className="mt-4 divide-y divide-tea-green-800 rounded-2xl border border-tea-green-800 sm:hidden">
                {displayed.map((item) => {
                  const kg = isSatuanKg(item.satuan);
                  return (
                    <div key={item.id} className="flex items-start justify-between gap-3 p-3.5">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-baltic-blue-100">{item.nama}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-medium text-baltic-blue-300">
                            {item.kategori}
                          </span>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              kg
                                ? 'bg-light-green-800 text-light-green-100'
                                : 'bg-tropical-teal-900 text-tropical-teal-200'
                            }`}
                          >
                            {item.satuan}
                          </span>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-sm font-extrabold text-baltic-blue-100">
                          {formatRupiah(item.hargaBeli)}
                        </div>
                        <div className="text-[11px] text-baltic-blue-300">/ {item.satuan}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer Row */}
        <div className="mt-5 flex flex-col items-start justify-between gap-3 border-t border-tea-green-800 pt-4 sm:flex-row sm:items-center">
          {!isFiltering && filtered.length > 7 ? (
            <TapScale>
              <Button
                type="button"
                variant="pillBaltic"
                size="pill"
                onClick={() => setShowAll((prev) => !prev)}
              >
                {showAll
                  ? 'Tampilkan Ringkas (7 Populer)'
                  : `Lihat Semua ${items.length} Jenis Sampah →`}
              </Button>
            </TapScale>
          ) : (
            <div className="text-xs font-semibold text-baltic-blue-500">
              Total katalog aktif: {items.length} jenis sampah
            </div>
          )}
          <p className="text-[11px] font-medium text-baltic-blue-500">
            *Harga mengacu standar BSI Surabaya, dapat disesuaikan pengurus.
          </p>
        </div>
      </div>
    </FadeIn>
  );
}
