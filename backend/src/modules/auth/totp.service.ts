import type { User } from '@prisma/client';
import { generateSecret, generateURI, verifySync } from 'otplib';
import { randomBytes } from 'node:crypto';
import { decrypt, encrypt } from '../../lib/crypto.js';
import { AppError } from '../../lib/errors.js';
import { verifyPassword } from '../../lib/password.js';
import { prisma } from '../../lib/prisma.js';
import { sha256 } from '../../lib/tokens.js';
import { recordAudit } from '../audit/audit.service.js';
import type { RequestContext } from './auth.types.js';
import { assertNotLocked, recordFailure } from './lockout.js';

const ISSUER = 'FundBridge';
const BACKUP_CODE_COUNT = 8;

const invalidCode = () => new AppError(400, 'INVALID_CODE', 'Invalid code');

// Accepts the code of the current 30-second step and the one before and after it
export function checkTotpCode(user: User, code: string) {
  if (!user.totpSecretEnc) return false;
  const secret = decrypt(user.totpSecretEnc);
  return verifySync({ secret, token: code, epochTolerance: 30 }).valid;
}

// "abcde-fghij" and "ABCDEFGHIJ" are the same code
const backupCodeHash = (userId: string, code: string) =>
  sha256(`${userId}:${code.toLowerCase().replace(/[^a-z0-9]/g, '')}`);

// Each backup code works once
export async function useBackupCode(userId: string, code: string) {
  const found = await prisma.backupCode.findFirst({
    where: { userId, codeHash: backupCodeHash(userId, code), usedAt: null },
  });
  if (!found) return false;
  const marked = await prisma.backupCode.updateMany({
    where: { id: found.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  return marked.count === 1;
}

// Step 1: make a secret. It is not active until the user proves it works (enable).
export async function setupTotp(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.totpEnabled)
    throw new AppError(409, 'TOTP_ALREADY_ENABLED', 'Two-factor login is already on');

  const secret = generateSecret();
  await prisma.user.update({ where: { id: userId }, data: { totpSecretEnc: encrypt(secret) } });
  // The browser turns this URL into the QR code
  return { otpauthUrl: generateURI({ issuer: ISSUER, label: user.email, secret }) };
}

// Turning two-factor on or off needs the password. Wrong answers count toward the same lockout as login.
async function checkPassword(
  user: User,
  password: string,
  action: 'enable' | 'disable',
  ctx: RequestContext,
) {
  assertNotLocked(user);
  if (await verifyPassword(user.passwordHash, password)) return;
  await recordFailure(user, `wrong_password_on_2fa_${action}`, ctx);
  // Not 401: the browser would take that as an expired login and send the request again
  throw new AppError(400, 'WRONG_PASSWORD', 'Wrong password');
}

// Step 2: turn it on and give the backup codes (shown only this once)
export async function enableTotp(
  userId: string,
  input: { password: string; code: string },
  ctx: RequestContext,
) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.totpEnabled)
    throw new AppError(409, 'TOTP_ALREADY_ENABLED', 'Two-factor login is already on');
  if (!user.totpSecretEnc) throw new AppError(400, 'TOTP_NOT_SET_UP', 'Start the setup first');
  await checkPassword(user, input.password, 'enable', ctx);
  if (!checkTotpCode(user, input.code)) throw invalidCode();

  const codes = Array.from({ length: BACKUP_CODE_COUNT }, () => randomBytes(5).toString('hex'));
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { totpEnabled: true } }),
    prisma.backupCode.deleteMany({ where: { userId } }),
    prisma.backupCode.createMany({
      data: codes.map((backupCode) => ({ userId, codeHash: backupCodeHash(userId, backupCode) })),
    }),
  ]);
  await recordAudit({
    actorUserId: userId,
    action: 'AUTH_2FA_ENABLED',
    entityType: 'user',
    entityId: userId,
    ...ctx,
  });

  return {
    backupCodes: codes.map((backupCode) => `${backupCode.slice(0, 5)}-${backupCode.slice(5)}`),
  };
}

export async function disableTotp(
  userId: string,
  input: { password: string; code: string },
  ctx: RequestContext,
) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!user.totpEnabled) throw new AppError(409, 'TOTP_NOT_ENABLED', 'Two-factor login is not on');
  if (user.role === 'ADMIN' || user.role === 'VERIFIER') {
    throw new AppError(403, 'TOTP_REQUIRED', 'Two-factor login is required for this role');
  }
  await checkPassword(user, input.password, 'disable', ctx);
  if (!checkTotpCode(user, input.code)) {
    await recordFailure(user, 'wrong_totp_code_on_2fa_disable', ctx);
    throw invalidCode();
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { totpEnabled: false, totpSecretEnc: null },
    }),
    prisma.backupCode.deleteMany({ where: { userId } }),
  ]);
  await recordAudit({
    actorUserId: userId,
    action: 'AUTH_2FA_DISABLED',
    entityType: 'user',
    entityId: userId,
    ...ctx,
  });
}
