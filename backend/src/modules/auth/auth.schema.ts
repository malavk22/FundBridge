import { z } from 'zod';
import { checkPasswordPolicy } from '../../lib/password.js';

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

const newPassword = z.string().superRefine((value, ctx) => {
  const problem = checkPasswordPolicy(value);
  if (problem) ctx.addIssue({ code: 'custom', message: problem });
});

const sixDigitCode = z.string().regex(/^\d{6}$/, 'Code must be 6 digits');

// strictObject rejects keys we do not know (docs/06-security.md)
export const registerSchema = z.strictObject({
  email,
  password: newPassword,
  fullName: z.string().trim().min(2).max(100),
  accountType: z.enum(['FOUNDER', 'INVESTOR']),
  acceptedTerms: z.literal(true, { error: 'You must accept the terms and privacy notice' }),
});

export const verifyEmailSchema = z.strictObject({ email, code: sixDigitCode });

export const resendOtpSchema = z.strictObject({ email });

export const loginSchema = z.strictObject({ email, password: z.string().min(1).max(128) });

export const loginTotpSchema = z
  .strictObject({
    tempToken: z.string().min(1),
    code: sixDigitCode.optional(),
    backupCode: z.string().trim().min(8).max(20).optional(),
  })
  .refine((body) => (body.code === undefined) !== (body.backupCode === undefined), {
    message: 'Send either code or backupCode',
  });

export const forgotPasswordSchema = z.strictObject({ email });

export const resetPasswordSchema = z.strictObject({
  token: z.string().min(20).max(200),
  newPassword,
});

export const totpEnableSchema = z.strictObject({ code: sixDigitCode });

export const totpDisableSchema = z.strictObject({
  password: z.string().min(1).max(128),
  code: sixDigitCode,
});

export const changePasswordSchema = z.strictObject({
  currentPassword: z.string().min(1).max(128),
  newPassword,
});
