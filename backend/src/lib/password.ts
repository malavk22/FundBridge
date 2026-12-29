import { argon2id, hash, verify, type HashOptions } from 'argon2';
import { randomBytes } from 'node:crypto';
import { env } from '../config/env.js';
import { commonPasswords } from './commonPasswords.js';

// argon2id with the library defaults. Tests use cheap settings so they run fast.
const options: HashOptions =
  env.NODE_ENV === 'test'
    ? { type: argon2id, memoryCost: 1024, timeCost: 1, parallelism: 1 }
    : { type: argon2id };

export function hashPassword(password: string) {
  return hash(password, options);
}

export async function verifyPassword(passwordHash: string, password: string) {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

// Returns an error message, or null when the password is acceptable.
export function checkPasswordPolicy(password: string): string | null {
  if (password.length < 10) return 'Password must be at least 10 characters';
  if (password.length > 128) return 'Password must be at most 128 characters';
  if (commonPasswords.has(password.toLowerCase())) return 'Password is too common';
  return null;
}

// Used when the email is unknown, so a wrong email takes as long as a wrong password.
let dummyHash: string | undefined;
export async function verifyAgainstDummy(password: string) {
  dummyHash ??= await hashPassword(randomBytes(16).toString('hex'));
  await verifyPassword(dummyHash, password);
}
