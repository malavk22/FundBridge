import { describe, expect, it } from 'vitest';
import { parseEnv } from './env.js';

describe('parseEnv', () => {
  it('accepts the example env', () => {
    const env = parseEnv(process.env);
    expect(env.PORT).toBe(4000);
    expect(env.SKIP_VIRUS_SCAN).toBe(true);
  });

  it('names every missing variable', () => {
    const broken = { ...process.env };
    delete broken.DATABASE_URL;
    delete broken.REDIS_URL;
    expect(() => parseEnv(broken)).toThrow(/DATABASE_URL[\s\S]*REDIS_URL/);
  });

  it('allows an empty SMTP_HOST in development but not in production', () => {
    expect(parseEnv({ ...process.env, SMTP_HOST: '' }).SMTP_HOST).toBe('');
    expect(() => parseEnv({ ...process.env, NODE_ENV: 'production', SMTP_HOST: '' })).toThrow(
      /SMTP_HOST/,
    );
  });

  it('rejects a short TOTP key', () => {
    expect(() => parseEnv({ ...process.env, TOTP_ENCRYPTION_KEY: 'abc' })).toThrow(
      /TOTP_ENCRYPTION_KEY/,
    );
  });
});
