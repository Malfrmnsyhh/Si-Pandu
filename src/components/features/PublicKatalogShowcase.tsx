'use client';
// src/components/features/PublicKatalogShowcase.tsx
// Pencarian & filter interaktif katalog harga sampah publik pada Landing Page

import { useState, useMemo } from 'react';
import { Search, Tags } from 'lucide-react';
import { formatRupiah } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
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

  const [showAll, setShowAll] = useState(false);
  const displayed = showAll || query.trim() || selectedKategori !== 'SEMUA'
    ? filtered
    : filtered.slice(0, 12);

  return (
    <div className="space-y-5">
      {/* Search + Category Pills */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari jenis sampah (misal: kardus, botol PET, jelantah)..."
            aria-label="Cari jenis sampah pada katalog harga publik"
            className="h-11 bg-white pl-10"
          />
        </div>
        <div className="text-xs font-medium text-slate-600">
          Menampilkan <strong className="text-slate-900">{displayed.length}</strong> dari{' '}
          <strong className="text-slate-900">{filtered.length}</strong> jenis sampah
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter kategori sampah">
        {categories.map((cat) => {
          const active = selectedKategori === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedKategori(cat)}
              aria-pressed={active}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active
                  ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50'
              }`}
            >
              {cat === 'SEMUA' ? `Semua (${items.length})` : cat}
            </button>
          );
        })}
      </div>

      {/* Grid Kartu Katalog */}
      {displayed.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-muted-foreground">
          <Tags className="mx-auto mb-2 h-8 w-8 opacity-35" />
          Tidak ditemukan jenis sampah yang cocok dengan pencarian &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {displayed.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="success" className="text-[10px]">
                    {item.kategori}
                  </Badge>
                  <span className="font-mono text-[11px] text-slate-400">{item.kode}</span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-slate-900">{item.nama}</h3>
                {item.deskripsi && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {item.deskripsi}
                  </p>
                )}
              </div>
              <div className="mt-3 flex items-baseline justify-between border-t border-slate-100 pt-2.5">
                <span className="text-xs text-slate-500">Harga beli warga</span>
                <div>
                  <span className="text-base font-extrabold text-emerald-700">
                    {formatRupiah(item.hargaBeli)}
                  </span>
                  <span className="text-xs text-slate-500">/{item.satuan}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tombol Tampilkan Semua */}
      {!showAll && !query.trim() && selectedKategori === 'SEMUA' && filtered.length > 12 && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="inline-flex items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-2.5 text-sm font-bold text-emerald-800 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Lihat Seluruh {filtered.length} Jenis Sampah
          </button>
        </div>
      )}
    </div>
  );
}
