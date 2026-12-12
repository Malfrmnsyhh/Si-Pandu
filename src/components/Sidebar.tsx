'use client';
// src/components/Sidebar.tsx
// Navigasi sidebar hijau Emerald berbasis role (Desktop & konten Mobile Sheet)

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import type { Role } from '@prisma/client';
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Recycle,
  Scale,
  ShieldCheck,
  Tags,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarProps {
  role: Role;
  nama: string;
  onNavigate?: () => void;
}

interface MenuItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const menuItems: MenuItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/nasabah', label: 'Data Warga / Nasabah', icon: Users },
  { href: '/setor', label: 'Setor Sampah', icon: Scale },
  { href: '/tabungan', label: 'Buku Tabungan', icon: Wallet },
  { href: '/katalog', label: 'Master Harga & Stok', icon: Tags },
  { href: '/penjualan', label: 'Jual ke Pengepul', icon: Truck },
  { href: '/laporan', label: 'Laporan Kas PKK', icon: BarChart3, adminOnly: true },
  { href: '/pengguna', label: 'Kelola Petugas', icon: ShieldCheck, adminOnly: true },
];

export default function Sidebar({ role, nama, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const visibleItems = menuItems.filter((item) => !item.adminOnly || role === 'ADMIN');

  return (
    <div className="flex h-full w-full flex-col bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-800 text-white">
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-white/15 px-5 py-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-800 shadow-sm">
          <Recycle className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-lg font-extrabold tracking-tight text-white">SI PANDU</div>
          <div className="truncate text-xs text-emerald-200/80">Bank Sampah PKK v2.0</div>
        </div>
      </div>

      {/* Quick Action */}
      <div className="px-4 pt-4 pb-2">
        <Link
          href="/setor?baru=1"
          onClick={onNavigate}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          <span>Input Setor Sampah</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-1">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60',
                    isActive
                      ? 'bg-white font-bold text-emerald-950 shadow-md'
                      : 'font-medium text-emerald-100/90 hover:bg-white/10 hover:text-white'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer User */}
      <div className="border-t border-white/15 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-xs font-bold text-white">{nama}</div>
            <div className="text-[11px] text-emerald-200/80">
              {role === 'ADMIN' ? 'Ketua PKK (Admin)' : 'Petugas Lapangan'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/login' })}
            title="Keluar"
            aria-label="Keluar dari sistem"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-rose-200 transition-colors hover:bg-rose-500/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
