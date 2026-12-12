// src/lib/email/smtp.ts
// Adapter pengiriman email menggunakan Nodemailer SMTP (untuk server produksi Docker)

import nodemailer from 'nodemailer';
import type { EmailPayload, EmailSendResult } from './index';

export async function sendViaSmtp(payload: EmailPayload): Promise<EmailSendResult> {
  const host = process.env.SMTP_HOST;
  const port = Number.parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host) {
    throw new Error('SMTP_HOST belum dikonfigurasi pada environment variables');
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    ...(user && pass ? { auth: { user, pass } } : {}),
  });

  const from = process.env.EMAIL_FROM || (user ? `Si Pandu PKK <${user}>` : 'no-reply@sipandu.local');

  const info = await transporter.sendMail({
    from,
    to: payload.to,
    subject: payload.subject,
    text: payload.text,
    html: payload.html,
  });

  return {
    provider: 'smtp',
    messageId: info.messageId,
  };
}
