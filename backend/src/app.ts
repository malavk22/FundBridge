import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { requestLogger } from './lib/logger.js';
import { bigIntToString } from './lib/money.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { lookupsRouter } from './modules/lookups/lookups.routes.js';
import { meRouter } from './modules/me/me.routes.js';
import { invitesRouter, orgsRouter } from './modules/orgs/orgs.routes.js';
import { startupsRouter } from './modules/startups/startups.routes.js';
import { investorsRouter } from './modules/investors/investors.routes.js';
import { roundsRouter } from './modules/rounds/rounds.routes.js';

export function createApp() {
  const app = express();
  app.set('json replacer', bigIntToString); // money is BigInt, JSON needs strings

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
  app.use('/api/v1/startups', startupsRouter);
  app.use('/api/v1/investors', investorsRouter);
  app.use('/api/v1/rounds', roundsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
