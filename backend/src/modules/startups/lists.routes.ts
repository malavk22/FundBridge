import { Router } from 'express';
import { requireOrgPermission } from '../../middleware/requireOrgPermission.js';
import { FOUNDER_ROLES, requireRole } from '../../middleware/requireRole.js';
import { validate } from '../../middleware/validate.js';
import { listResources } from './lists.config.js';
import * as controller from './lists.controller.js';

// Mounted at /:id inside startups.routes.ts, after the login check and the rate limit
export const listsRouter = Router({ mergeParams: true });

const editor = [requireRole(FOUNDER_ROLES), requireOrgPermission('EDITOR')];
const notEmpty = (body: object) => Object.keys(body).length > 0;

// Any logged-in user may read a list (the privacy check is in the service).
// Changing needs a founder-side user with EDITOR permission.
for (const resource of listResources) {
  const base = `/${resource.path}`;
  const patchSchema = resource.schema
    .partial()
    .refine(notEmpty, { message: 'Send at least one field' });

  listsRouter.get(base, controller.list(resource));
  listsRouter.post(base, editor, validate(resource.schema), controller.create(resource));
  listsRouter.patch(`${base}/:itemId`, editor, validate(patchSchema), controller.update(resource));
  listsRouter.delete(`${base}/:itemId`, editor, controller.remove(resource));
}

listsRouter.get(
  '/versions',
  requireRole(FOUNDER_ROLES),
  requireOrgPermission('VIEWER'),
  controller.versions,
);
