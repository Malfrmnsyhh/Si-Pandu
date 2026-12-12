// src/lib/email/index.ts
// Abstraksi Email Service: mendukung Resend (dev lokal), SMTP (prod Docker), dan Console fallback

import { sendViaConsole } from './console';
import { sendViaResend } from './resend';
import { sendViaSmtp } from './smtp';

export type EmailProvider = 'resend' | 'smtp' | 'console';

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  provider: EmailProvider;
  messageId?: string;
}

export function resolveEmailProvider(): EmailProvider {
  const configured = (process.env.EMAIL_PROVIDER || '').trim().toLowerCase();

  if (configured === 'smtp') {
    if (process.env.SMTP_HOST) return 'smtp';
    if (process.env.NODE_ENV !== 'production') return 'console';
    throw new Error('EMAIL_PROVIDER=smtp tetapi SMTP_HOST belum diatur');
  }

  if (configured === 'resend') {
    if (process.env.RESEND_API_KEY) return 'resend';
    if (process.env.NODE_ENV !== 'production') return 'console';
    throw new Error('EMAIL_PROVIDER=resend tetapi RESEND_API_KEY belum diatur');
  }

  if (configured === 'console') {
    return 'console';
  }

  // Auto-detect fallback jika EMAIL_PROVIDER belum diset eksplisit
  if (process.env.SMTP_HOST) return 'smtp';
  if (process.env.RESEND_API_KEY) return 'resend';
  return 'console';
}

export async function sendEmail(payload: EmailPayload): Promise<EmailSendResult> {
  const provider = resolveEmailProvider();

  if (provider === 'resend') {
    return sendViaResend(payload);
  }
  if (provider === 'smtp') {
    return sendViaSmtp(payload);
  }
  return sendViaConsole(payload);
}
