import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { addMember, bearer, createOrg, loginAs, resetDatabase } from '../test/helpers.js';
import { errorHandler } from './errorHandler.js';
import { requireAuth } from './requireAuth.js';
import { requireOrgPermission } from './requireOrgPermission.js';
import { FOUNDER_ROLES, INVESTOR_ROLES, requireRole } from './requireRole.js';

beforeEach(resetDatabase);

// One founder-side route and one investor-side route, as later milestones will write them
function testApp() {
  const app = express();
  const ok: express.RequestHandler = (_req, res) => {
    res.json({ data: 'ok' });
  };
  app.put(
    '/startups/:id/basics',
    requireAuth,
    requireRole(FOUNDER_ROLES),
    requireOrgPermission('EDITOR'),
    ok,
  );
  app.put(
    '/investors/:id/thesis',
    requireAuth,
    requireRole(INVESTOR_ROLES),
    requireOrgPermission('EDITOR'),
    ok,
  );
  app.use(errorHandler);
  return app;
}

async function call(path: string, email: string) {
  const { accessToken } = await loginAs(email);
  return request(testApp()).put(path).set('Authorization', bearer(accessToken));
}

describe('founder-side routes: both founder roles, the org permission decides', () => {
  it('accept FOUNDER_OWNER and a FOUNDER_MEMBER with EDITOR', async () => {
    const { org, owner } = await createOrg('STARTUP');
    const editor = await addMember(org.id, 'STARTUP', 'EDITOR');
    expect(editor.user.role).toBe('FOUNDER_MEMBER');
    expect((await call(`/startups/${org.id}/basics`, owner.email)).status).toBe(200);
    expect((await call(`/startups/${org.id}/basics`, editor.user.email)).status).toBe(200);
  });

  it('refuse a FOUNDER_MEMBER who is only a VIEWER with 403 INSUFFICIENT_PERMISSION', async () => {
    const { org } = await createOrg('STARTUP');
    const viewer = await addMember(org.id, 'STARTUP', 'VIEWER');
    const res = await call(`/startups/${org.id}/basics`, viewer.user.email);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('INSUFFICIENT_PERMISSION');
  });

  it('refuse investors, even an owner, with 403 FORBIDDEN', async () => {
    const { org } = await createOrg('STARTUP');
    const investor = await createOrg('INVESTOR');
    const res = await call(`/startups/${org.id}/basics`, investor.owner.email);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('refuse a founder of another startup', async () => {
    const { org } = await createOrg('STARTUP');
    const other = await createOrg('STARTUP');
    expect((await call(`/startups/${org.id}/basics`, other.owner.email)).status).toBe(403);
  });
});

describe('investor-side routes: both investor roles, the org permission decides', () => {
  it('accept INVESTOR_OWNER and an INVESTOR_ANALYST with EDITOR, refuse a VIEWER analyst', async () => {
    const { org, owner } = await createOrg('INVESTOR');
    const editor = await addMember(org.id, 'INVESTOR', 'EDITOR');
    const viewer = await addMember(org.id, 'INVESTOR', 'VIEWER');
    expect(editor.user.role).toBe('INVESTOR_ANALYST');

    expect((await call(`/investors/${org.id}/thesis`, owner.email)).status).toBe(200);
    expect((await call(`/investors/${org.id}/thesis`, editor.user.email)).status).toBe(200);
    expect((await call(`/investors/${org.id}/thesis`, viewer.user.email)).status).toBe(403);
  });

  it('refuse founders', async () => {
    const { org } = await createOrg('INVESTOR');
    const founder = await createOrg('STARTUP');
    expect((await call(`/investors/${org.id}/thesis`, founder.owner.email)).status).toBe(403);
  });
});

describe('requireOrgPermission', () => {
  it('returns 404 for an id that is not a UUID', async () => {
    const { owner } = await createOrg();
    expect((await call('/startups/not-a-uuid/basics', owner.email)).status).toBe(404);
  });
});
