// Only the length rule (10 characters) is enforced, by the server too. The meter is a hint.
export const MIN_PASSWORD_LENGTH = 10;

export type PasswordStrength = { bars: 0 | 1 | 2 | 3 | 4; label: string; ok: boolean };

export function checkPasswordStrength(password: string): PasswordStrength {
  if (password.length === 0) return { bars: 0, label: '', ok: false };
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { bars: 1, label: `At least ${MIN_PASSWORD_LENGTH} characters`, ok: false };
  }

  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((pattern) =>
    pattern.test(password),
  ).length;
  let bars = 1;
  if (password.length >= 12) bars += 1;
  if (kinds >= 3) bars += 1;
  if (password.length >= 16 || kinds === 4) bars += 1;

  const labels = ['', 'Okay password', 'Good password', 'Strong password', 'Very strong password'];
  return { bars: Math.min(bars, 4) as 1 | 2 | 3 | 4, label: labels[Math.min(bars, 4)], ok: true };
}
