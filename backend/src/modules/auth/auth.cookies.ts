import type { CookieOptions, Request, Response } from 'express';

const NAME = 'refresh_token';
export const REFRESH_DAYS = 7;

// Only sent to /api/v1/auth, never readable by JavaScript (docs/06-security.md)
const options: CookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  path: '/api/v1/auth',
};

export function setRefreshCookie(res: Response, token: string) {
  res.cookie(NAME, token, { ...options, maxAge: REFRESH_DAYS * 24 * 60 * 60 * 1000 });
}

export function clearRefreshCookie(res: Response) {
  res.clearCookie(NAME, options);
}

export function readRefreshCookie(req: Request): string | null {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === NAME) return decodeURIComponent(rest.join('='));
  }
  return null;
}
