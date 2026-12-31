import { Router } from 'express';
import { generalLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { FOUNDER_ROLES, ORG_ROLES, requireRole } from '../../middleware/requireRole.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './rounds.controller.js';
import * as schema from './rounds.schema.js';

export const roundsRouter = Router();

roundsRouter.use(requireAuth, generalLimit, requireRole(ORG_ROLES));

// Reading is open to both sides. Changing needs a founder-side user. The routes with a round id
// cannot use requireOrgPermission, so the service finds the round's org and checks EDITOR there.
const founder = requireRole(FOUNDER_ROLES);
roundsRouter.get('/:id', controller.get);
roundsRouter.post('/', founder, validate(schema.roundSchema), controller.create);
roundsRouter.patch('/:id', founder, validate(schema.patchRoundSchema), controller.update);
roundsRouter.post('/:id/open', founder, controller.open);
roundsRouter.post('/:id/close', founder, controller.close);
roundsRouter.put(
  '/:id/fund-usage',
  founder,
  validate(schema.fundUsageSchema),
  controller.saveFundUsage,
);
