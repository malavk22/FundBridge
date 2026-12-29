import { Router } from 'express';
import { checkHealth } from './health.service.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  const { ok, services } = await checkHealth();
  res.status(ok ? 200 : 503).json({ data: { status: ok ? 'ok' : 'degraded', services } });
});
