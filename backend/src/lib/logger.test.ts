import express from 'express';
import pino from 'pino';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { logOptions, redactUrl, requestLogger } from './logger.js';

// A real request goes through a real pinoHttp, and we read the lines it writes
async function logLinesFor(send: (app: express.Express) => Promise<unknown>) {
  const lines: string[] = [];
  const log = pino({ level: 'info', ...logOptions }, { write: (line: string) => lines.push(line) });
  const app = express();
  app.use(requestLogger(log));
  app.post('/api/v1/invites/:token/accept', (_req, res) => {
    res.cookie('refresh_token', 'SECRET-SET-COOKIE', { httpOnly: true });
    res.json({ data: {} });
  });
  app.get('/api/v1/auth/check', (_req, res) => res.json({ data: {} }));
  await send(app);
  await new Promise((resolve) => setImmediate(resolve)); // the line is written when the response finishes
  return lines.join('');
}

describe('request logs', () => {
  it('do not contain the login token, cookies or tokens in the address', async () => {
    const logs = await logLinesFor((app) =>
      request(app)
        .post('/api/v1/invites/SECRET-INVITE-TOKEN/accept')
        .set('Authorization', 'Bearer SECRET-ACCESS-JWT')
        .set('Cookie', 'refresh_token=SECRET-REFRESH-COOKIE'),
    );

    for (const secret of [
      'SECRET-ACCESS-JWT',
      'SECRET-REFRESH-COOKIE',
      'SECRET-SET-COOKIE',
      'SECRET-INVITE-TOKEN',
    ]) {
      expect(logs).not.toContain(secret);
    }
    expect(logs).toContain('[Redacted]');
  });

  it('hide a token in the query string', async () => {
    const logs = await logLinesFor((app) =>
      request(app).get('/api/v1/auth/check?token=SECRET-RESET-TOKEN&page=2'),
    );

    expect(logs).not.toContain('SECRET-RESET-TOKEN');
    expect(logs).toContain('page=2');
  });

  it('still say what happened: method, address and status', async () => {
    const logs = await logLinesFor((app) =>
      request(app).post('/api/v1/invites/SECRET-INVITE-TOKEN/accept'),
    );

    expect(logs).toContain('"method":"POST"');
    expect(logs).toContain('/api/v1/invites/[Redacted]/accept');
    expect(logs).toContain('"statusCode":200');
  });
});

describe('redactUrl', () => {
  it('only changes addresses that carry a token', () => {
    expect(redactUrl('/api/v1/me')).toBe('/api/v1/me');
    expect(redactUrl('/api/v1/invites/abc123/accept')).toBe('/api/v1/invites/[Redacted]/accept');
    expect(redactUrl('/reset-password?token=abc&x=1')).toBe('/reset-password?token=[Redacted]&x=1');
  });
});
