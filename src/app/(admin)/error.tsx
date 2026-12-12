'use client';
// src/app/(admin)/error.tsx
// Error boundary untuk halaman admin

import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminError({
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
            Terjadi Kesalahan Memuat Data
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Halaman tidak dapat dimuat saat ini. Pastikan koneksi database aktif lalu coba muat ulang.
          </p>
          {process.env.NODE_ENV !== 'production' && error.message && (
            <pre className="overflow-auto rounded-lg bg-slate-100 p-2.5 text-xs text-slate-700">
              {error.message}
            </pre>
          )}
          <Button onClick={reset} className="w-full">
            <RefreshCw className="h-4 w-4" />
            <span>Coba Muat Ulang</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
