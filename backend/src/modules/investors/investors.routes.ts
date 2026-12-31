import { Router } from 'express';
import { generalLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireOrgPermission } from '../../middleware/requireOrgPermission.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './investors.controller.js';
import * as schema from './investors.schema.js';
import { portfolioRouter } from './portfolio.routes.js';

export const investorsRouter = Router();

investorsRouter.use(requireAuth, generalLimit);

// Any logged-in user may open an investor profile
investorsRouter.get('/:id', controller.get);
investorsRouter.use('/:id', portfolioRouter);

const editor = requireOrgPermission('EDITOR');
investorsRouter.put('/:id', editor, validate(schema.profileSchema), controller.save);
investorsRouter.put(
  '/:id/preferences',
  editor,
  validate(schema.preferencesSchema),
  controller.savePreferences,
);
