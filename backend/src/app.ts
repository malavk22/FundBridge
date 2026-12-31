import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { requestLogger } from './lib/logger.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { lookupsRouter } from './modules/lookups/lookups.routes.js';
import { meRouter } from './modules/me/me.routes.js';
import { invitesRouter, orgsRouter } from './modules/orgs/orgs.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
  app.use(express.json());
  app.use(requestLogger());

  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/me', meRouter);
  app.use('/api/v1/lookups', lookupsRouter);
  app.use('/api/v1/orgs', orgsRouter);
  app.use('/api/v1/invites', invitesRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
