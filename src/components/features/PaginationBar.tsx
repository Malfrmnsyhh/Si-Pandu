// src/components/features/PaginationBar.tsx
// Komponen pagination berbasis URL searchParams

import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PaginationBarProps {
  basePath: string;
  page: number;
  totalPages: number;
  totalItems: number;
  queryParams?: Record<string, string | undefined>;
}

function buildHref(
  basePath: string,
  targetPage: number,
  queryParams?: Record<string, string | undefined>
) {
  const params = new URLSearchParams();
  if (queryParams) {
    for (const [k, v] of Object.entries(queryParams)) {
      if (v) params.set(k, v);
    }
  }
  if (targetPage > 1) params.set('page', String(targetPage));
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export default function PaginationBar({
  basePath,
  page,
  totalPages,
  totalItems,
  queryParams,
}: PaginationBarProps) {
  if (totalPages <= 1 && totalItems === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground">
      <div>
        Menampilkan halaman <strong className="text-slate-900">{page}</strong> dari{' '}
        <strong className="text-slate-900">{totalPages}</strong> ({totalItems} total data)
      </div>
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          {page > 1 ? (
            <Button asChild size="sm" variant="outline">
              <Link href={buildHref(basePath, page - 1, queryParams)}>
                <ChevronLeft className="h-4 w-4" />
                <span>Sebelumnya</span>
              </Link>
            </Button>
          ) : (
            <Button size="sm" variant="outline" disabled>
              <ChevronLeft className="h-4 w-4" />
              <span>Sebelumnya</span>
            </Button>
          )}
          {page < totalPages ? (
            <Button asChild size="sm" variant="outline">
              <Link href={buildHref(basePath, page + 1, queryParams)}>
                <span>Berikutnya</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : (
            <Button size="sm" variant="outline" disabled>
              <span>Berikutnya</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
