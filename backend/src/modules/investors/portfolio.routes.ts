import { Router } from 'express';
import { requireOrgPermission } from '../../middleware/requireOrgPermission.js';
import { INVESTOR_ROLES, requireRole } from '../../middleware/requireRole.js';
import { validate } from '../../middleware/validate.js';
import { childResources } from './portfolio.config.js';
import * as controller from './portfolio.controller.js';

// Mounted at /:id inside investors.routes.ts, after the login check and the rate limit
export const portfolioRouter = Router({ mergeParams: true });

const editor = [requireRole(INVESTOR_ROLES), requireOrgPermission('EDITOR')];
const notEmpty = (body: object) => Object.keys(body).length > 0;

// Any logged-in user may read (the service hides private rows). Changing needs EDITOR.
for (const resource of childResources) {
  const base = `/${resource.path}`;
  const patchSchema = resource.patchSchema.refine(notEmpty, { message: 'Send at least one field' });

  portfolioRouter.get(base, controller.list(resource));
  portfolioRouter.post(base, editor, validate(resource.schema), controller.create(resource));
  portfolioRouter.patch(
    `${base}/:itemId`,
    editor,
    validate(patchSchema),
    controller.update(resource),
  );
  portfolioRouter.delete(`${base}/:itemId`, editor, controller.remove(resource));
}
