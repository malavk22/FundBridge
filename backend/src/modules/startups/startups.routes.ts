import { Router } from 'express';
import { generalLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireOrgPermission } from '../../middleware/requireOrgPermission.js';
import { validate } from '../../middleware/validate.js';
import { listForStartup } from '../rounds/rounds.controller.js';
import { listsRouter } from './lists.routes.js';
import * as controller from './startups.controller.js';
import * as schema from './startups.schema.js';

export const startupsRouter = Router();

startupsRouter.use(requireAuth, generalLimit);

// Any logged-in user may open a profile, but the answer only has the sections they may see
startupsRouter.get('/:id', controller.get);
startupsRouter.use('/:id', listsRouter);
startupsRouter.get('/:id/rounds', listForStartup);

const editor = requireOrgPermission('EDITOR');
startupsRouter.put(
  '/:id/basics',
  editor,
  validate(schema.basicsSchema),
  controller.saveSection('basics'),
);
startupsRouter.put(
  '/:id/product',
  editor,
  validate(schema.productSchema),
  controller.saveSection('product'),
);
startupsRouter.put(
  '/:id/market',
  editor,
  validate(schema.marketSchema),
  controller.saveSection('market'),
);
startupsRouter.put(
  '/:id/privacy',
  requireOrgPermission('OWNER'),
  validate(schema.privacySchema),
  controller.saveSection('privacy'),
);
