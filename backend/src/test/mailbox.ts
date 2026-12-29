// Replaces lib/mailer in tests: emails are collected here instead of being sent.
import type { Mail } from '../lib/mailer.js';

export const sentMails: Mail[] = [];

export async function sendMail(mail: Mail) {
  sentMails.push(mail);
}

export function clearMailbox() {
  sentMails.length = 0;
}

export function mailsTo(email: string) {
  return sentMails.filter((mail) => mail.to === email);
}

export function lastMailTo(email: string) {
  return mailsTo(email).at(-1);
}

export function codeFromMail(mail: Mail | undefined) {
  return mail?.text.match(/\b(\d{6})\b/)?.[1];
}

export function tokenFromMail(mail: Mail | undefined) {
  return mail?.text.match(/token=([\w-]+)/)?.[1];
}

export function inviteTokenFromMail(mail: Mail | undefined) {
  return mail?.text.match(/\/invite\/([\w-]+)/)?.[1];
}
