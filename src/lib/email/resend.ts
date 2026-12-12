// src/lib/email/resend.ts
// Adapter pengiriman email menggunakan Resend API (untuk pengembangan lokal / cloud)

import { Resend } from 'resend';
import type { EmailPayload, EmailSendResult } from './index';

export async function sendViaResend(payload: EmailPayload): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY belum dikonfigurasi pada environment variables');
  }

  const from = process.env.EMAIL_FROM || 'Si Pandu PKK <onboarding@resend.dev>';
  const resend = new Resend(apiKey);

  const { data, error } = await resend.emails.send({
    from,
    to: payload.to,
    subject: payload.subject,
    html: payload.html,
    text: payload.text,
  });

  if (error) {
    throw new Error(`Resend error: ${error.message}`);
  }

  return {
    provider: 'resend',
    messageId: data?.id,
  };
}
