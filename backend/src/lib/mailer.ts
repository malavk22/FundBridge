import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

// With SMTP_HOST set, mail goes to that server (Mailpit, or Brevo in production).
// With SMTP_HOST empty (development only, env.ts refuses this in production), the mail is printed
// in the terminal instead, so the sign-up code and reset link can be copied from there.
const transport = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: false,
  auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
});

export type Mail = { to: string; subject: string; text: string };

export async function sendMail(mail: Mail) {
  if (!env.SMTP_HOST) {
    printMail(mail);
    return;
  }
  await transport.sendMail({ from: env.MAIL_FROM, ...mail });
}

export function formatMailForTerminal(mail: Mail) {
  return [
    '',
    '---- EMAIL (not sent, SMTP_HOST is empty) ----',
    `To:      ${mail.to}`,
    `Subject: ${mail.subject}`,
    '',
    mail.text,
    '----------------------------------------------',
    '',
  ].join('\n');
}

// console.log on purpose: the logger would squash the line breaks and hide the code
function printMail(mail: Mail) {
  console.log(formatMailForTerminal(mail));
}
