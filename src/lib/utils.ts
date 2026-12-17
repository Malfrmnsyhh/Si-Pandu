// src/lib/utils.ts
// Fungsi-fungsi helper yang dipakai di seluruh aplikasi

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Gabungkan class Tailwind secara aman (shadcn/ui standard)
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format angka ke format Rupiah Indonesia
 * Contoh: 145000 → "Rp 145.000"
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format angka desimal Indonesia (untuk berat Kg / jumlah unit)
 */
export function formatAngka(value: number, maxFractionDigits = 2): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

/**
 * Format tanggal lengkap WIB ke bahasa Indonesia
 */
export function formatTanggalIndo(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Format tanggal pendek WIB (dd/mm/yyyy HH:mm)
 */
export function formatTanggalPendek(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Ambil string YYYY-MM-DD pada zona waktu Asia/Jakarta (WIB)
 */
export function getWibDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/**
 * Cek apakah dua tanggal jatuh pada hari kalender yang sama di WIB (Asia/Jakarta)
 */
export function isSameWibDay(a: Date, b: Date = new Date()): boolean {
  return getWibDateKey(a) === getWibDateKey(b);
}

/**
 * Ambil Date UTC yang mewakili awal bulan berjalan pada zona waktu WIB (YYYY-MM-01 00:00:00 +07:00)
 */
export function getWibStartOfMonth(date: Date = new Date()): Date {
  const [year, month] = getWibDateKey(date).split('-');
  return new Date(`${year}-${month}-01T00:00:00.000+07:00`);
}

/**
 * Parse rentang tanggal YYYY-MM-DD ke Date UTC yang mewakili 00:00:00 WIB - 23:59:59.999 WIB
 */
export function parseWibDateRange(fromStr?: string | null, toStr?: string | null): {
  gte?: Date;
  lte?: Date;
} | undefined {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  const result: { gte?: Date; lte?: Date } = {};

  if (fromStr && dateRegex.test(fromStr)) {
    const start = new Date(`${fromStr}T00:00:00.000+07:00`);
    if (!Number.isNaN(start.getTime())) result.gte = start;
  }

  if (toStr && dateRegex.test(toStr)) {
    const end = new Date(`${toStr}T23:59:59.999+07:00`);
    if (!Number.isNaN(end.getTime())) result.lte = end;
  }

  return result.gte || result.lte ? result : undefined;
}

/**
 * Generate random hex string (aman di Node maupun Browser)
 */
function randomHex(length: number): string {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, length)
    .toUpperCase();
}

/**
 * Generate kode unik transaksi dengan prefix + tanggal WIB + 4 hex acak
 */
export function generateKodeTransaksi(prefix: 'STR' | 'WDR' | 'JUAL'): string {
  const dateStr = getWibDateKey(new Date()).replace(/-/g, '');
  return `${prefix}-${dateStr}-${randomHex(4)}`;
}

/**
 * Generate kode nasabah berikutnya dari kode terakhir (anti duplikat pasca hapus)
 * Contoh: "W-003" -> "W-004", null -> "W-001"
 */
export function generateNextKodeNasabah(lastKode?: string | null): string {
  if (!lastKode) return 'W-001';
  const match = lastKode.match(/(\d+)$/);
  const nextNum = match ? parseInt(match[1], 10) + 1 : 1;
  return `W-${String(nextNum).padStart(3, '0')}`;
}

/**
 * Format nomor HP ke format internasional untuk WhatsApp
 */
export function formatNoHpWa(noHp: string): string {
  const cleaned = noHp.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0')) {
    return '62' + cleaned.slice(1);
  }
  return cleaned;
}

const DEFAULT_ADMIN_WA = '6285163223304';

/**
 * Ambil nomor WhatsApp Admin terstandardisasi dari NEXT_PUBLIC_ADMIN_WA
 */
export function getAdminWaNumber(): string {
  const raw = process.env.NEXT_PUBLIC_ADMIN_WA || DEFAULT_ADMIN_WA;
  const normalized = formatNoHpWa(raw);
  return normalized.length >= 9 ? normalized : DEFAULT_ADMIN_WA;
}

/**
 * Buat tautan wa.me ke Admin Si Pandu dengan pesan bawaan opsional
 */
export function buildAdminWaHref(message?: string): string {
  const number = getAdminWaNumber();
  if (!message) return `https://wa.me/${number}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/**
 * Format nomor WhatsApp Indonesia (628xxx) menjadi tampilan rapi "+62 8xx-xxxx-xxxx"
 */
export function formatNoHpDisplay(noHp: string): string {
  const wa = formatNoHpWa(noHp);
  if (wa.startsWith('62') && wa.length >= 11) {
    const local = wa.slice(2);
    const p1 = local.slice(0, 3);
    const p2 = local.slice(3, 7);
    const p3 = local.slice(7);
    return `+62 ${p1}-${p2}-${p3}`;
  }
  return noHp;
}

/**
 * Hitung subtotal rupiah dari jumlah × harga satuan
 */
export function hitungSubtotalRupiah(jumlah: number, hargaSatuan: number): number {
  return Math.round(jumlah * hargaSatuan);
}

/**
 * Cek apakah satuan termasuk kelompok berat (kg) atau unit (buah/lainnya)
 */
export function isSatuanKg(satuan: string): boolean {
  return satuan.trim().toLowerCase() === 'kg';
}
