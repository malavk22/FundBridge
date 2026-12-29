import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const queryRaw = vi.fn();
const ping = vi.fn();
const send = vi.fn();

vi.mock('../../lib/prisma.js', () => ({ prisma: { $queryRaw: queryRaw } }));
vi.mock('../../lib/redis.js', () => ({ redis: { status: 'ready', ping } }));
vi.mock('../../lib/s3.js', () => ({ s3: { send } }));

const { createApp } = await import('../../app.js');

describe('GET /api/v1/health', () => {
  beforeEach(() => {
    queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    ping.mockResolvedValue('PONG');
    send.mockResolvedValue({});
  });

  it('returns 200 when everything is up', async () => {
    const res = await request(createApp()).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      status: 'ok',
      services: { db: 'up', redis: 'up', s3: 'up' },
    });
  });

  it('returns 503 and names the service that is down', async () => {
    ping.mockRejectedValue(new Error('connection refused'));
    const res = await request(createApp()).get('/api/v1/health');
    expect(res.status).toBe(503);
    expect(res.body.data.status).toBe('degraded');
    expect(res.body.data.services).toEqual({ db: 'up', redis: 'down', s3: 'up' });
  });

  it('returns the standard error body for an unknown route', async () => {
    const res = await request(createApp()).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
