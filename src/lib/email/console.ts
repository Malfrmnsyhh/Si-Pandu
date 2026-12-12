// src/lib/email/console.ts
// Fallback adapter untuk development/testing offline (mencetak email ke log server)

import type { EmailPayload, EmailSendResult } from './index';

export async function sendViaConsole(payload: EmailPayload): Promise<EmailSendResult> {
  console.log('\n================= [SI PANDU EMAIL CONSOLE FALLBACK] =================');
  console.log(`To      : ${payload.to}`);
  console.log(`Subject : ${payload.subject}`);
  console.log('---------------------------------------------------------------------');
  console.log(payload.text);
  console.log('=====================================================================\n');

  return {
    provider: 'console',
    messageId: `console-${Date.now()}`,
  };
}
