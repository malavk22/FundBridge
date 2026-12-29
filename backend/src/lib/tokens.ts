import jwt from 'jsonwebtoken';
import { createHash, randomBytes } from 'node:crypto';
import type { OrgPermission, UserRole } from '@prisma/client';
import { env } from '../config/env.js';

export function sha256(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export function randomToken(bytes: number) {
  return randomBytes(bytes).toString('base64url');
}

export type AccessClaims = {
  userId: string;
  role: UserRole;
  orgId: string | null;
  orgPermission: OrgPermission | null;
  sessionId: string;
  familyId: string; // the device: stays the same when the refresh token is rotated
};

// "typ" stops one kind of token from being used as another.
export function signAccessToken(claims: AccessClaims) {
  return jwt.sign(
    {
      typ: 'access',
      role: claims.role,
      orgId: claims.orgId,
      orgPermission: claims.orgPermission,
      sessionId: claims.sessionId,
      familyId: claims.familyId,
    },
    env.JWT_ACCESS_SECRET,
    { algorithm: 'HS256', subject: claims.userId, expiresIn: '15m' },
  );
}

// Throws if the token is invalid, expired or not an access token.
export function verifyAccessToken(token: string): AccessClaims {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  if (typeof payload === 'string' || payload.typ !== 'access' || !payload.sub) {
    throw new Error('not an access token');
  }
  return {
    userId: payload.sub,
    role: payload.role,
    orgId: payload.orgId ?? null,
    orgPermission: payload.orgPermission ?? null,
    sessionId: payload.sessionId,
    familyId: payload.familyId,
  };
}

// Short-lived token handed out after the password step when the user still has to give a TOTP code.
export function signTotpToken(userId: string) {
  return jwt.sign({ typ: 'totp-login' }, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: '5m',
  });
}

export function verifyTotpToken(token: string): string {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  if (typeof payload === 'string' || payload.typ !== 'totp-login' || !payload.sub) {
    throw new Error('not a totp token');
  }
  return payload.sub;
}
