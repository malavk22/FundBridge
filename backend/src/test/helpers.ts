import type { Response } from 'supertest';
import request from 'supertest';
import type { UserRole } from '@prisma/client';
import { createApp } from '../app.js';
import { hashPassword } from '../lib/password.js';
import { prisma } from '../lib/prisma.js';
import { clearFakeRedis } from './fakeRedis.js';
import { clearMailbox } from './mailbox.js';

export const TEST_PASSWORD = 'Correct-horse-9';

export const api = () => request(createApp());

// Empties the user data and the audit log (lookup tables are kept)
export async function resetDatabase() {
  await prisma.$executeRawUnsafe('TRUNCATE "users", "audit_events" RESTART IDENTITY CASCADE');
  clearFakeRedis();
  clearMailbox();
}

type UserOverrides = {
  email?: string;
  role?: UserRole;
  password?: string;
  verified?: boolean;
  status?: 'ACTIVE' | 'SUSPENDED' | 'BANNED';
};

let counter = 0;

export async function createUser(overrides: UserOverrides = {}) {
  counter += 1;
  const password = overrides.password ?? TEST_PASSWORD;
  const user = await prisma.user.create({
    data: {
      email: overrides.email ?? `user${counter}@example.com`,
      passwordHash: await hashPassword(password),
      fullName: `Test User ${counter}`,
      role: overrides.role ?? 'FOUNDER_OWNER',
      emailVerifiedAt: overrides.verified === false ? null : new Date(),
      status: overrides.status ?? 'ACTIVE',
      termsAcceptedAt: new Date(),
      termsVersion: 'test',
    },
  });
  return { user, password };
}

// The Cookie header value for the refresh token in a response, e.g. "refresh_token=abc"
export function refreshCookieFrom(res: Response) {
  const cookies = res.headers['set-cookie'] as unknown as string[] | undefined;
  const cookie = cookies?.find((c) => c.startsWith('refresh_token='));
  return cookie?.split(';')[0];
}

// Logs in through the API. Returns the access token and the refresh cookie.
export async function loginAs(email: string, password = TEST_PASSWORD) {
  const res = await api().post('/api/v1/auth/login').send({ email, password });
  if (res.status !== 200 || !res.body.data.accessToken) {
    throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return {
    accessToken: res.body.data.accessToken as string,
    cookie: refreshCookieFrom(res) as string,
  };
}

export const bearer = (token: string) => `Bearer ${token}`;

export const CSRF_HEADER = { 'X-Requested-With': 'fundbridge' };
