import { Prisma, type User } from '@prisma/client';
import { randomInt } from 'node:crypto';
import { AppError } from '../../lib/errors.js';
import { hashPassword, verifyAgainstDummy, verifyPassword } from '../../lib/password.js';
import { prisma } from '../../lib/prisma.js';
import { sha256, signTotpToken, verifyTotpToken } from '../../lib/tokens.js';
import { recordAudit } from '../audit/audit.service.js';
import { sendVerificationEmail } from './auth.emails.js';
import { publicUser, type RequestContext } from './auth.types.js';
import { assertNotLocked, clearFailureCounter, recordFailure } from './lockout.js';
import { createSession } from './session.service.js';
import { checkTotpCode, useBackupCode } from './totp.service.js';

// Shown to the user at sign-up; change it when the privacy notice changes
export const CURRENT_TERMS_VERSION = '2026-12-29';

const OTP_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;

const invalidCode = () => new AppError(400, 'INVALID_CODE', 'Invalid or expired code');
const wrongLogin = () => new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');

// The code is salted with the user id so the same code gives a different hash for each user
const otpHash = (userId: string, code: string) => sha256(`${userId}:${code}`);

async function createAndSendOtp(user: User) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await prisma.otpCode.create({
    data: {
      userId: user.id,
      purpose: 'EMAIL_VERIFY',
      codeHash: otpHash(user.id, code),
      expiresAt: new Date(Date.now() + OTP_MINUTES * 60 * 1000),
    },
  });
  await sendVerificationEmail(user.email, code);
}

export async function register(
  input: { email: string; password: string; fullName: string; accountType: 'FOUNDER' | 'INVESTOR' },
  ctx: RequestContext,
) {
  const passwordHash = await hashPassword(input.password);
  let user: User;
  try {
    user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: input.fullName,
        role: input.accountType === 'FOUNDER' ? 'FOUNDER_OWNER' : 'INVESTOR_OWNER',
        termsAcceptedAt: new Date(),
        termsVersion: CURRENT_TERMS_VERSION,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
    }
    throw error;
  }

  await createAndSendOtp(user);
  await recordAudit({
    actorUserId: user.id,
    action: 'AUTH_REGISTER',
    entityType: 'user',
    entityId: user.id,
    ...ctx,
    details: { accountType: input.accountType, termsVersion: CURRENT_TERMS_VERSION },
  });
  return { email: user.email };
}

export async function verifyEmail(email: string, code: string, ctx: RequestContext) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.emailVerifiedAt) throw invalidCode();

  const otp = await prisma.otpCode.findFirst({
    where: { userId: user.id, purpose: 'EMAIL_VERIFY', usedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  if (!otp || otp.expiresAt <= new Date()) throw invalidCode();

  // Count the try first, so parallel guesses cannot get past the limit
  const attempt = await prisma.otpCode.update({
    where: { id: otp.id },
    data: { attempts: { increment: 1 } },
  });
  if (attempt.attempts > OTP_MAX_ATTEMPTS) throw invalidCode();
  if (otp.codeHash !== otpHash(user.id, code)) throw invalidCode();

  await prisma.$transaction([
    prisma.otpCode.update({ where: { id: otp.id }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } }),
  ]);
  await recordAudit({
    actorUserId: user.id,
    action: 'AUTH_EMAIL_VERIFIED',
    entityType: 'user',
    entityId: user.id,
    ...ctx,
  });
}

// Answers the same whether or not the email exists
export async function resendOtp(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.emailVerifiedAt) return;

  await prisma.otpCode.updateMany({
    where: { userId: user.id, purpose: 'EMAIL_VERIFY', usedAt: null },
    data: { usedAt: new Date() },
  });
  await createAndSendOtp(user);
}

export async function login(email: string, password: string, ctx: RequestContext) {
  const user = await prisma.user.findFirst({ where: { email, deletedAt: null } });
  if (!user) {
    await verifyAgainstDummy(password); // same time as a wrong password
    await recordAudit({
      action: 'AUTH_LOGIN_FAILED',
      ...ctx,
      details: { reason: 'unknown_email' },
    });
    throw wrongLogin();
  }

  assertNotLocked(user);

  if (!(await verifyPassword(user.passwordHash, password))) {
    await recordFailure(user, 'wrong_password', ctx);
    throw wrongLogin();
  }

  // These come after the password check so they are not shown to someone who only guessed an email
  if (user.status !== 'ACTIVE') {
    throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account is not active');
  }
  if (!user.emailVerifiedAt) {
    throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'Verify your email first');
  }
  const mustHaveTotp = user.role === 'ADMIN' || user.role === 'VERIFIER';
  if (mustHaveTotp && !user.totpEnabled) {
    throw new AppError(
      403,
      'TOTP_SETUP_REQUIRED',
      'Two-factor login must be set up for this account',
    );
  }

  if (user.totpEnabled) return { needsTotp: true as const, tempToken: signTotpToken(user.id) };
  return finishLogin(user, ctx, 'password');
}

export async function loginWithTotp(
  input: { tempToken: string; code?: string; backupCode?: string },
  ctx: RequestContext,
) {
  let userId: string;
  try {
    userId = verifyTotpToken(input.tempToken);
  } catch {
    throw new AppError(401, 'INVALID_TOKEN', 'Login expired, start again');
  }

  const user = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
  if (!user || !user.totpEnabled || user.status !== 'ACTIVE') {
    throw new AppError(401, 'INVALID_TOKEN', 'Login expired, start again');
  }
  assertNotLocked(user);

  const ok = input.code
    ? checkTotpCode(user, input.code)
    : await useBackupCode(user.id, input.backupCode ?? '');
  if (!ok) {
    await recordFailure(user, input.code ? 'wrong_totp_code' : 'wrong_backup_code', ctx);
    throw new AppError(401, 'INVALID_CODE', 'Invalid code');
  }
  return finishLogin(user, ctx, input.code ? 'totp' : 'backup_code');
}

async function finishLogin(user: User, ctx: RequestContext, method: string) {
  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
  });
  await clearFailureCounter(user.id);

  const tokens = await createSession(user, ctx);
  await recordAudit({
    actorUserId: user.id,
    action: 'AUTH_LOGIN',
    entityType: 'user',
    entityId: user.id,
    ...ctx,
    details: { method },
  });
  return { ...tokens, user: publicUser(user) };
}
