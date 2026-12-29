import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

// In development this goes to Mailpit (port 1025); in production to Brevo.
const transport = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: false,
  auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
});

export type Mail = { to: string; subject: string; text: string };

export async function sendMail(mail: Mail) {
  await transport.sendMail({ from: env.MAIL_FROM, ...mail });
}
