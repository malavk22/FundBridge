import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import { sendMail, type Mail } from '../../lib/mailer.js';

// A failed email must not break the request: the user can ask for a new code or link.
async function send(mail: Mail) {
  try {
    await sendMail(mail);
  } catch (error) {
    logger.error({ err: error, subject: mail.subject }, 'could not send email');
  }
}

export function sendVerificationEmail(to: string, code: string) {
  return send({
    to,
    subject: 'Your FundBridge verification code',
    text: `Your FundBridge verification code is ${code}.\nIt expires in 10 minutes. If you did not sign up, ignore this email.`,
  });
}

export function sendPasswordResetEmail(to: string, token: string) {
  const link = `${env.CLIENT_URL}/reset-password?token=${token}`;
  return send({
    to,
    subject: 'Reset your FundBridge password',
    text: `Use this link to choose a new password. It works once and expires in 30 minutes:\n${link}\nIf you did not ask for this, ignore this email.`,
  });
}

export function sendReuseAlertEmail(to: string) {
  return send({
    to,
    subject: 'Security alert: a FundBridge login session was reused',
    text: 'An old login session of your account was used again. This can mean someone copied it, so we signed that device out.\nIf this was not you, please reset your password.',
  });
}
