import { postJson } from '../lib/api';
import type { RegisterForm } from '../pages/auth/registerSchema';

// The auth calls that the pages make. Login, 2FA and logout live in auth/AuthContext.tsx,
// because they also change who is logged in.

export function registerAccount(values: RegisterForm) {
  return postJson('/auth/register', values);
}

export function verifyEmail(email: string, code: string) {
  return postJson('/auth/verify-email', { email, code });
}

export function resendVerificationCode(email: string) {
  return postJson('/auth/resend-otp', { email });
}

export function requestPasswordReset(email: string) {
  return postJson('/auth/forgot-password', { email });
}

export function resetPassword(token: string, newPassword: string) {
  return postJson('/auth/reset-password', { token, newPassword });
}
