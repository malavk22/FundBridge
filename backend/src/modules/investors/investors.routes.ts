import { Router } from 'express';
import { generalLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireOrgPermission } from '../../middleware/requireOrgPermission.js';
import { INVESTOR_ROLES, ORG_ROLES, requireRole } from '../../middleware/requireRole.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './investors.controller.js';
import * as schema from './investors.schema.js';
import { portfolioRouter } from './portfolio.routes.js';

export const investorsRouter = Router();

investorsRouter.use(requireAuth, generalLimit, requireRole(ORG_ROLES));

// Any logged-in user of either side may open an investor profile
investorsRouter.get('/:id', controller.get);
investorsRouter.use('/:id', portfolioRouter);

// Changing needs an investor-side user, and then the org permission
const editor = [requireRole(INVESTOR_ROLES), requireOrgPermission('EDITOR')];
investorsRouter.put('/:id', editor, validate(schema.profileSchema), controller.save);
investorsRouter.put(
  '/:id/preferences',
  editor,
  validate(schema.preferencesSchema),
  controller.savePreferences,
);
