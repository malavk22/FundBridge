import { z } from 'zod';
import { MIN_PASSWORD_LENGTH } from '../../lib/passwordStrength';

// Same rules as backend/src/modules/auth/auth.schema.ts. The server checks again.
const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));

export const newPassword = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`)
  .max(128, 'Password is too long');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({ newPassword });

export const sixDigitCodeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Enter the 6 digit code'),
});

// Backup codes are 8 to 20 characters
export const backupCodeSchema = z.object({
  code: z.string().trim().min(8, 'Enter your backup code').max(20, 'Backup code is too long'),
});

export type LoginForm = z.infer<typeof loginSchema>;
export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;
export type CodeForm = z.infer<typeof sixDigitCodeSchema>;
