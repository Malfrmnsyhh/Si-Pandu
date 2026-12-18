// src/app/(portal)/loading.tsx
// Skeleton loading halaman Portal Warga

import { Skeleton } from '@/components/ui/skeleton';

export default function PortalLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-48 w-full rounded-3xl" />
      <Skeleton className="h-14 w-full rounded-xl" />
      <div className="space-y-3">
        <Skeleton className="h-10 w-72 rounded-lg" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    </div>
  );
}
