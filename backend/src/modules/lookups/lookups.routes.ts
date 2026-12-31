import { Router } from 'express';
import { generalLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { listDocTypes, listLocations, listSectors, listStages } from './lookups.service.js';

export const lookupsRouter = Router();

// Every route needs a login, like the rest of the API. Any role may read the lists.
lookupsRouter.use(requireAuth, generalLimit);

lookupsRouter.get('/sectors', async (_req, res) => {
  res.json({ data: await listSectors() });
});

lookupsRouter.get('/stages', async (_req, res) => {
  res.json({ data: await listStages() });
});

lookupsRouter.get('/locations', async (_req, res) => {
  res.json({ data: await listLocations() });
});

lookupsRouter.get('/doc-types', async (_req, res) => {
  res.json({ data: await listDocTypes() });
});
