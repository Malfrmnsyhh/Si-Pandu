'use client';
// src/app/(portal)/error.tsx
// Error boundary untuk Portal Warga

import Link from 'next/link';
import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function PortalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center p-4">
      <Card className="w-full max-w-md border-rose-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-rose-700">
            <AlertCircle className="h-5 w-5" />
            Gagal Memuat Portal Warga
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Data tabungan tidak dapat dimuat saat ini. Silakan periksa koneksi internet Anda lalu
            coba muat ulang.
          </p>
          {process.env.NODE_ENV !== 'production' && error.message && (
            <pre className="overflow-auto rounded-lg bg-slate-100 p-2.5 text-xs text-slate-700">
              {error.message}
            </pre>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={reset} className="flex-1">
              <RefreshCw className="h-4 w-4" />
              <span>Coba Muat Ulang</span>
            </Button>
            <Button asChild variant="outline" className="flex-1">
              <Link href="/">
                <ArrowLeft className="h-4 w-4" />
                <span>Beranda</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
