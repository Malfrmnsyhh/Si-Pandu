// src/lib/utils.ts
// Fungsi-fungsi helper yang dipakai di seluruh aplikasi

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
 * Format tanggal ke bahasa Indonesia
 * Contoh: new Date() → "Jumat, 21 November 2026"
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
 * Format tanggal pendek
 * Contoh: new Date() → "21/11/2026 19:30"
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
 * Generate kode transaksi unik
 * Contoh: "TRX-20261121-A1B2"
 */
export function generateKodeTrx(): string {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TRX-${dateStr}-${randomStr}`;
}

/**
 * Generate kode nasabah berikutnya
 * Contoh: 5 nasabah → "W-006"
 */
export function generateKodeNasabah(totalNasabah: number): string {
  const nomor = String(totalNasabah + 1).padStart(3, '0');
  return `W-${nomor}`;
}

/**
 * Format nomor HP ke format internasional untuk WhatsApp
 * Contoh: "0812-3456-7890" → "628123456789"
 */
export function formatNoHpWa(noHp: string): string {
  const cleaned = noHp.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0')) {
    return '62' + cleaned.slice(1);
  }
  return cleaned;
}

/**
 * Hitung total rupiah dari berat × harga
 */
export function hitungTotalRupiah(berat: number, hargaSatuan: number): number {
  return Math.round(berat * hargaSatuan);
}

/**
 * Gabungkan class names (seperti clsx)
 */
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
