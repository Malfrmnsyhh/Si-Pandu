// src/lib/otp.ts
// Manajemen OTP Email 6 digit: generate, hash SHA-256, cooldown 60 dtk, TTL 10 mnt, maks 5 gagal

import crypto from 'crypto';
import type { OtpPurpose } from '@prisma/client';
import { prisma } from './prisma';
import { sendEmail } from './email';
import { buildOtpEmailTemplate } from './email/templates';

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_COOLDOWN_SECONDS = 60;

export function generateNumericOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(code: string, userId: number, purpose: OtpPurpose): string {
  const pepper = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'sipandu-otp-fallback';
  return crypto
    .createHash('sha256')
    .update(`${userId}:${purpose}:${code}:${pepper}`)
    .digest('hex');
}

export function safeCompareHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export interface IssueOtpResult {
  ok: boolean;
  provider?: string;
  cooldownSeconds?: number;
  devCode?: string;
  error?: string;
}

export async function issueEmailOtp(params: {
  userId: number;
  email: string;
  nama: string;
  purpose: OtpPurpose;
}): Promise<IssueOtpResult> {
  const now = new Date();
  const cooldownCutoff = new Date(now.getTime() - OTP_COOLDOWN_SECONDS * 1000);

  // Cek cooldown kirim ulang (60 detik)
  const recent = await prisma.emailOtp.findFirst({
    where: {
      userId: params.userId,
      purpose: params.purpose,
      createdAt: { gte: cooldownCutoff },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (recent) {
    const elapsedSec = Math.floor((now.getTime() - recent.createdAt.getTime()) / 1000);
    const remaining = Math.max(1, OTP_COOLDOWN_SECONDS - elapsedSec);
    return {
      ok: false,
      cooldownSeconds: remaining,
      error: `Tunggu ${remaining} detik sebelum meminta kode OTP lagi.`,
    };
  }

  // Batalkan OTP lama yang belum dipakai untuk tujuan yang sama
  await prisma.emailOtp.updateMany({
    where: {
      userId: params.userId,
      purpose: params.purpose,
      usedAt: null,
    },
    data: { usedAt: now },
  });

  const code = generateNumericOtp();
  const codeHash = hashOtpCode(code, params.userId, params.purpose);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MINUTES * 60 * 1000);

  await prisma.emailOtp.create({
    data: {
      userId: params.userId,
      email: params.email.toLowerCase(),
      purpose: params.purpose,
      codeHash,
      expiresAt,
    },
  });

  const template = buildOtpEmailTemplate({
    nama: params.nama,
    code,
    purpose: params.purpose,
    ttlMinutes: OTP_TTL_MINUTES,
  });

  const sent = await sendEmail({
    to: params.email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });

  return {
    ok: true,
    provider: sent.provider,
    ...(process.env.NODE_ENV !== 'production' && sent.provider === 'console'
      ? { devCode: code }
      : {}),
  };
}

export interface VerifyOtpResult {
  valid: boolean;
  email?: string;
  error?: string;
}

export async function verifyEmailOtp(params: {
  userId: number;
  code: string;
  purpose: OtpPurpose;
  consume?: boolean;
}): Promise<VerifyOtpResult> {
  const now = new Date();
  const otp = await prisma.emailOtp.findFirst({
    where: {
      userId: params.userId,
      purpose: params.purpose,
      usedAt: null,
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!otp) {
    return { valid: false, error: 'Kode OTP tidak ditemukan atau sudah digunakan.' };
  }

  if (otp.expiresAt < now) {
    await prisma.emailOtp.update({
      where: { id: otp.id },
      data: { usedAt: now },
    });
    return { valid: false, error: 'Kode OTP sudah kedaluwarsa. Silakan minta kode baru.' };
  }

  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    await prisma.emailOtp.update({
      where: { id: otp.id },
      data: { usedAt: now },
    });
    return {
      valid: false,
      error: 'Terlalu banyak percobaan salah. Silakan minta kode OTP baru.',
    };
  }

  const candidateHash = hashOtpCode(params.code.trim(), params.userId, params.purpose);
  const matched = safeCompareHex(candidateHash, otp.codeHash);

  if (!matched) {
    const nextAttempts = otp.attempts + 1;
    await prisma.emailOtp.update({
      where: { id: otp.id },
      data: {
        attempts: nextAttempts,
        ...(nextAttempts >= OTP_MAX_ATTEMPTS ? { usedAt: now } : {}),
      },
    });
    const sisa = Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts);
    return {
      valid: false,
      error:
        sisa > 0
          ? `Kode OTP salah. Sisa percobaan: ${sisa} kali.`
          : 'Batas percobaan terlampaui. Silakan minta kode OTP baru.',
    };
  }

  if (params.consume !== false) {
    await prisma.emailOtp.update({
      where: { id: otp.id },
      data: { usedAt: now },
    });
  }

  return { valid: true, email: otp.email };
}
