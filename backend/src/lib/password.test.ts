import { describe, expect, it } from 'vitest';
import { checkPasswordPolicy, hashPassword, verifyPassword } from './password.js';

describe('checkPasswordPolicy', () => {
  it('rejects passwords shorter than 10 characters', () => {
    expect(checkPasswordPolicy('Short-1')).toMatch(/at least 10/);
    expect(checkPasswordPolicy('123456789')).toMatch(/at least 10/);
  });

  it('accepts a 10 character password', () => {
    expect(checkPasswordPolicy('Abcdefgh-1')).toBeNull();
  });

  it('rejects very long passwords', () => {
    expect(checkPasswordPolicy('a'.repeat(129))).toMatch(/at most 128/);
  });

  it('rejects common passwords, in any letter case', () => {
    expect(checkPasswordPolicy('password123')).toMatch(/too common/);
    expect(checkPasswordPolicy('PassWord123')).toMatch(/too common/);
    expect(checkPasswordPolicy('1234567890')).toMatch(/too common/);
  });
});

describe('hashPassword and verifyPassword', () => {
  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hashPassword('Correct-horse-9');
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(hash, 'Correct-horse-9')).toBe(true);
    expect(await verifyPassword(hash, 'Correct-horse-8')).toBe(false);
  });

  it('gives a different hash each time (random salt)', async () => {
    expect(await hashPassword('Correct-horse-9')).not.toBe(await hashPassword('Correct-horse-9'));
  });

  it('returns false for a value that is not a hash', async () => {
    expect(await verifyPassword('not-a-hash', 'whatever')).toBe(false);
  });
});
