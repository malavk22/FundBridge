import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import { sendMail } from '../../lib/mailer.js';

// A failed email must not break the request: the owner can send the invite again.
export async function sendInviteEmail(to: string, orgName: string, token: string) {
  const link = `${env.CLIENT_URL}/invite/${token}`;
  try {
    await sendMail({
      to,
      subject: `You are invited to join ${orgName} on FundBridge`,
      text: `You have been invited to join ${orgName} on FundBridge.\nLog in with this email address and open the link. It works once and expires in 7 days:\n${link}`,
    });
  } catch (error) {
    logger.error({ err: error }, 'could not send invite email');
  }
}
