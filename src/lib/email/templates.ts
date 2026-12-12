// src/lib/email/templates.ts
// Template email HTML & teks polos untuk OTP Si Pandu

import type { OtpPurpose } from '@prisma/client';

const PURPOSE_META: Record<
  OtpPurpose,
  { subject: string; title: string; intro: string }
> = {
  AKTIVASI: {
    subject: 'Kode Verifikasi Aktivasi Akun — Si Pandu PKK',
    title: 'Aktivasi Akun Si Pandu',
    intro:
      'Gunakan kode verifikasi berikut untuk mengaktifkan dan memverifikasi alamat email akun Si Pandu Anda.',
  },
  RESET_PASSWORD: {
    subject: 'Kode OTP Reset Kata Sandi — Si Pandu PKK',
    title: 'Reset Kata Sandi Si Pandu',
    intro:
      'Kami menerima permintaan pengaturan ulang kata sandi untuk akun Si Pandu Anda. Masukkan kode OTP berikut untuk melanjutkan.',
  },
  UBAH_EMAIL: {
    subject: 'Kode Verifikasi Perubahan Email — Si Pandu PKK',
    title: 'Verifikasi Alamat Email Baru',
    intro:
      'Masukkan kode verifikasi berikut untuk mengonfirmasi perubahan alamat email pada akun Si Pandu Anda.',
  },
};

export function buildOtpEmailTemplate(params: {
  nama: string;
  code: string;
  purpose: OtpPurpose;
  ttlMinutes: number;
}): { subject: string; html: string; text: string } {
  const meta = PURPOSE_META[params.purpose];
  const safeNama = params.nama.replace(/[<>&"]/g, '');

  const text = [
    `Halo ${safeNama},`,
    '',
    meta.intro,
    '',
    `KODE OTP ANDA: ${params.code}`,
    '',
    `Kode ini berlaku selama ${params.ttlMinutes} menit dan hanya dapat digunakan satu kali.`,
    'Jangan bagikan kode ini kepada siapa pun termasuk petugas.',
    '',
    'Salam hangat,',
    'Pengurus Bank Sampah Si Pandu PKK',
  ].join('\n');

  const html = `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${meta.subject}</title>
</head>
<body style="margin:0;padding:24px;background-color:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
    <div style="background:linear-gradient(135deg,#065f46,#059669);padding:24px;text-align:center;color:#ffffff;">
      <div style="font-size:20px;font-weight:700;letter-spacing:0.5px;">SI PANDU PKK</div>
      <div style="font-size:13px;opacity:0.9;margin-top:4px;">Sistem Informasi Bank Sampah &amp; Tabungan Warga</div>
    </div>
    <div style="padding:28px 24px;">
      <h2 style="margin:0 0 12px;font-size:18px;color:#0f172a;">${meta.title}</h2>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">Halo <strong>${safeNama}</strong>,</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334155;">${meta.intro}</p>
      <div style="background:#ecfdf5;border:1px dashed #10b981;border-radius:12px;padding:18px;text-align:center;margin:20px 0;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:#047857;font-weight:600;">Kode Verifikasi (OTP)</div>
        <div style="font-size:32px;font-weight:800;letter-spacing:8px;color:#065f46;margin-top:6px;">${params.code}</div>
      </div>
      <p style="margin:0 0 8px;font-size:13px;color:#64748b;">
        Kode berlaku selama <strong>${params.ttlMinutes} menit</strong> dan hanya dapat dipakai 1 kali.
      </p>
      <p style="margin:0;font-size:12px;color:#94a3b8;">
        Jika Anda tidak merasa meminta kode ini, abaikan email ini dan jangan bagikan kode kepada siapa pun.
      </p>
    </div>
    <div style="background:#f8fafc;padding:14px 24px;text-align:center;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
      Bank Sampah Si Pandu — Simpanan Terpadu Warga PKK
    </div>
  </div>
</body>
</html>`.trim();

  return { subject: meta.subject, html, text };
}
