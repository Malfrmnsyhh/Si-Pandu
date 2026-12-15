// tests/business-logic.test.ts
// Automated unit tests untuk core business logic, keamanan CSV/Excel, OTP, rate-limit, & Email provider

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatNoHpWa,
  generateKodeTransaksi,
  generateNextKodeNasabah,
  hitungSubtotalRupiah,
  isSameWibDay,
  isSatuanKg,
  parseWibDateRange,
} from '../src/lib/utils';
import { buildExcelBuffer, buildSafeCsv, sanitizeSpreadsheetCell } from '../src/lib/export';
import { generateNumericOtp, hashOtpCode, safeCompareHex } from '../src/lib/otp';
import { checkRateLimit, clearRateLimit } from '../src/lib/rate-limit';
import { resolveEmailProvider } from '../src/lib/email';
import { suggestNextPeriode } from '../src/lib/periode';

describe('Kalkulasi & Pemisahan Satuan Bank Sampah', () => {
  it('menghitung subtotal rupiah dengan pembulatan yang tepat', () => {
    assert.equal(hitungSubtotalRupiah(2.5, 1300), 3250);
    assert.equal(hitungSubtotalRupiah(0.3, 125), 38);
    assert.equal(hitungSubtotalRupiah(10, 400), 4000);
  });

  it('memisahkan satuan kg dan buah dengan akurat', () => {
    assert.equal(isSatuanKg('kg'), true);
    assert.equal(isSatuanKg('KG '), true);
    assert.equal(isSatuanKg('buah'), false);
    assert.equal(isSatuanKg('pcs'), false);
  });
});

describe('Generator Kode Unik Anti-Duplikat & Zona Waktu WIB', () => {
  it('generateNextKodeNasabah melanjutkan nomor terakhir (TC-05)', () => {
    assert.equal(generateNextKodeNasabah(null), 'W-001');
    assert.equal(generateNextKodeNasabah('W-001'), 'W-002');
    assert.equal(generateNextKodeNasabah('W-003'), 'W-004');
    assert.equal(generateNextKodeNasabah('W-099'), 'W-100');
    assert.equal(generateNextKodeNasabah('W-999'), 'W-1000');
  });

  it('generateKodeTransaksi menghasilkan format prefix-YYYYMMDD-4HEX', () => {
    const str = generateKodeTransaksi('STR');
    const wdr = generateKodeTransaksi('WDR');
    const jual = generateKodeTransaksi('JUAL');
    assert.match(str, /^STR-\d{8}-[0-9A-F]{4}$/);
    assert.match(wdr, /^WDR-\d{8}-[0-9A-F]{4}$/);
    assert.match(jual, /^JUAL-\d{8}-[0-9A-F]{4}$/);
  });

  it('parseWibDateRange mem-parse awal & akhir hari pada +07:00 WIB', () => {
    const range = parseWibDateRange('2026-12-12', '2026-12-12');
    assert.ok(range?.gte);
    assert.ok(range?.lte);
    // 2026-12-12 00:00:00 WIB = 2026-12-11 17:00:00 UTC
    assert.equal(range.gte.toISOString(), '2026-12-11T17:00:00.000Z');
    assert.equal(range.lte.toISOString(), '2026-12-12T16:59:59.999Z');
    assert.equal(parseWibDateRange('invalid-date', null), undefined);
  });

  it('isSameWibDay membedakan pergantian hari di WIB', () => {
    const a = new Date('2026-12-11T17:05:00.000Z'); // 12 Des 00:05 WIB
    const b = new Date('2026-12-12T16:50:00.000Z'); // 12 Des 23:50 WIB
    const c = new Date('2026-12-12T17:05:00.000Z'); // 13 Des 00:05 WIB
    assert.equal(isSameWibDay(a, b), true);
    assert.equal(isSameWibDay(a, c), false);
  });

  it('formatNoHpWa menormalkan 08xx ke 628xx', () => {
    assert.equal(formatNoHpWa('0812-3456-7890'), '6281234567890');
    assert.equal(formatNoHpWa('+62 812 3456'), '628123456');
  });
});

describe('Keamanan Export CSV & ExcelJS (TC-12)', () => {
  it('menetralkan CSV Formula Injection (=, +, -, @)', () => {
    assert.equal(sanitizeSpreadsheetCell('=CMD()'), "'=CMD()");
    assert.equal(sanitizeSpreadsheetCell('+1+1'), "'+1+1");
    assert.equal(sanitizeSpreadsheetCell('-2+3'), "'-2+3");
    assert.equal(sanitizeSpreadsheetCell('@SUM(A1:A2)'), "'@SUM(A1:A2)");
    assert.equal(sanitizeSpreadsheetCell('Ibu Siti'), 'Ibu Siti');
    assert.equal(sanitizeSpreadsheetCell(15000), 15000);
  });

  it('buildSafeCsv menyertakan BOM UTF-8 dan melindungi sel berbahaya', () => {
    const csv = buildSafeCsv(['Nama', 'Nilai'], [['=HYPERLINK("http://evil")', 5000]]);
    assert.ok(csv.startsWith('\uFEFF'));
    assert.ok(csv.includes('"\'=HYPERLINK(""http://evil"")"'));
  });

  it('buildExcelBuffer menghasilkan binary ZIP/XLSX valid', async () => {
    const buf = await buildExcelBuffer({
      sheetName: 'Setoran',
      title: 'Laporan Uji',
      headers: ['Kode', 'Nama', 'Total'],
      rows: [['STR-20261212-ABCD', '=BAD()', 12000]],
    });
    assert.ok(buf.length > 100);
    // Signature file ZIP (.xlsx) selalu diawali byte PK (0x50 0x4B)
    assert.equal(buf[0], 0x50);
    assert.equal(buf[1], 0x4b);
  });
});

describe('Keamanan OTP Email, Rate Limiter & Provider Abstraction', () => {
  it('generateNumericOtp selalu 6 digit & hash SHA-256 cocok dengan timing-safe compare', () => {
    const code = generateNumericOtp();
    assert.match(code, /^\d{6}$/);
    const h1 = hashOtpCode(code, 7, 'RESET_PASSWORD');
    const h2 = hashOtpCode(code, 7, 'RESET_PASSWORD');
    const hWrong = hashOtpCode('000000', 7, 'RESET_PASSWORD');
    assert.equal(safeCompareHex(h1, h2), true);
    if (code !== '000000') {
      assert.equal(safeCompareHex(h1, hWrong), false);
    }
  });

  it('rate limiter memblokir setelah melampaui batas request', () => {
    const key = `test-rl-${Date.now()}`;
    clearRateLimit(key);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
    const blocked = checkRateLimit(key, 2, 60_000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds >= 1);
    clearRateLimit(key);
  });

  it('resolveEmailProvider mendukung pergantian Resend (dev) dan SMTP (prod) via env', () => {
    const origProvider = process.env.EMAIL_PROVIDER;
    const origResend = process.env.RESEND_API_KEY;
    const origSmtp = process.env.SMTP_HOST;

    try {
      process.env.EMAIL_PROVIDER = 'resend';
      process.env.RESEND_API_KEY = 're_test_123';
      assert.equal(resolveEmailProvider(), 'resend');

      process.env.EMAIL_PROVIDER = 'smtp';
      process.env.SMTP_HOST = 'smtp.example.com';
      assert.equal(resolveEmailProvider(), 'smtp');

      process.env.EMAIL_PROVIDER = 'console';
      assert.equal(resolveEmailProvider(), 'console');
    } finally {
      if (origProvider === undefined) delete process.env.EMAIL_PROVIDER;
      else process.env.EMAIL_PROVIDER = origProvider;
      if (origResend === undefined) delete process.env.RESEND_API_KEY;
      else process.env.RESEND_API_KEY = origResend;
      if (origSmtp === undefined) delete process.env.SMTP_HOST;
      else process.env.SMTP_HOST = origSmtp;
    }
  });
});

describe('Manajemen Periode Tutup Buku (Metode A)', () => {
  it('suggestNextPeriode menghasilkan kode & nama periode berikutnya tanpa bentrok', () => {
    const next1 = suggestNextPeriode('2026', ['2026']);
    assert.equal(next1.kode, '2027');
    assert.equal(next1.nama, 'Periode 2027');

    const next2 = suggestNextPeriode('2026', ['2026', '2027']);
    assert.equal(next2.kode, '2026-2');
    assert.equal(next2.nama, 'Periode 2026-2');
  });
});
