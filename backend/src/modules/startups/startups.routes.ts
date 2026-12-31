import { Router } from 'express';
import { generalLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireOrgPermission } from '../../middleware/requireOrgPermission.js';
import { FOUNDER_ROLES, ORG_ROLES, requireRole } from '../../middleware/requireRole.js';
import { validate } from '../../middleware/validate.js';
import { listForStartup } from '../rounds/rounds.controller.js';
import { listsRouter } from './lists.routes.js';
import * as controller from './startups.controller.js';
import * as schema from './startups.schema.js';

export const startupsRouter = Router();

startupsRouter.use(requireAuth, generalLimit, requireRole(ORG_ROLES));

// Any logged-in user of either side may open a profile, but the answer only has the sections they may see
startupsRouter.get('/:id', controller.get);
startupsRouter.use('/:id', listsRouter);
startupsRouter.get('/:id/rounds', listForStartup);

// Changing a startup profile needs a founder-side user, and then the org permission
const editor = [requireRole(FOUNDER_ROLES), requireOrgPermission('EDITOR')];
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
  requireRole(FOUNDER_ROLES),
  requireOrgPermission('OWNER'),
  validate(schema.privacySchema),
  controller.saveSection('privacy'),
);
