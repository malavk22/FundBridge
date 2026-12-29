import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { env } from '../config/env.js';
import {
  randomToken,
  sha256,
  signAccessToken,
  signTotpToken,
  verifyAccessToken,
  verifyTotpToken,
} from './tokens.js';

const claims = {
  userId: 'a3bb189e-8bf9-3888-9912-ace4e6543002',
  role: 'FOUNDER_OWNER' as const,
  orgId: null,
  orgPermission: null,
  sessionId: 'b3bb189e-8bf9-3888-9912-ace4e6543002',
  familyId: 'c3bb189e-8bf9-3888-9912-ace4e6543002',
};

describe('sha256 and randomToken', () => {
  it('hashes to the known value', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('makes long, different tokens', () => {
    const a = randomToken(64);
    expect(a.length).toBeGreaterThanOrEqual(80);
    expect(a).not.toBe(randomToken(64));
  });
});

describe('access tokens', () => {
  it('can be verified and carry the claims', () => {
    expect(verifyAccessToken(signAccessToken(claims))).toEqual(claims);
  });

  it('expire after 15 minutes', () => {
    const payload = jwt.decode(signAccessToken(claims)) as { iat: number; exp: number };
    expect(payload.exp - payload.iat).toBe(15 * 60);
  });

  it('are refused when changed', () => {
    const token = signAccessToken(claims);
    expect(() => verifyAccessToken(token.slice(0, -2) + 'xx')).toThrow();
  });

  it('are refused when signed with another secret', () => {
    const forged = jwt.sign({ typ: 'access' }, 'another-secret-another-secret', { subject: 'x' });
    expect(() => verifyAccessToken(forged)).toThrow();
  });

  it('are refused when expired', () => {
    const expired = jwt.sign(
      { typ: 'access', sessionId: 's', familyId: 'f' },
      env.JWT_ACCESS_SECRET,
      {
        subject: claims.userId,
        expiresIn: -10,
      },
    );
    expect(() => verifyAccessToken(expired)).toThrow(/expired/);
  });

  it('are refused when the algorithm is "none"', () => {
    const none = jwt.sign({ typ: 'access' }, '', { algorithm: 'none', subject: claims.userId });
    expect(() => verifyAccessToken(none)).toThrow();
  });
});

describe('totp login tokens', () => {
  it('give back the user id', () => {
    expect(verifyTotpToken(signTotpToken(claims.userId))).toBe(claims.userId);
  });

  it('cannot be used as an access token, and the other way round', () => {
    expect(() => verifyAccessToken(signTotpToken(claims.userId))).toThrow();
    expect(() => verifyTotpToken(signAccessToken(claims))).toThrow();
  });
});
