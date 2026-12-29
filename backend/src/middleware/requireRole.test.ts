import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { errorHandler } from './errorHandler.js';
import { requireAuth } from './requireAuth.js';
import { requireRole } from './requireRole.js';
import { bearer, createUser, loginAs, resetDatabase } from '../test/helpers.js';

beforeEach(resetDatabase);

function appWithAdminRoute() {
  const app = express();
  app.get('/admin-only', requireAuth, requireRole(['ADMIN']), (_req, res) => {
    res.json({ data: 'secret' });
  });
  app.use(errorHandler);
  return app;
}

describe('requireRole', () => {
  it('returns 401 without login and 403 for the wrong role', async () => {
    const { user } = await createUser({ role: 'INVESTOR_OWNER' });
    const { accessToken } = await loginAs(user.email);
    expect((await request(appWithAdminRoute()).get('/admin-only')).status).toBe(401);
    const res = await request(appWithAdminRoute())
      .get('/admin-only')
      .set('Authorization', bearer(accessToken));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});
