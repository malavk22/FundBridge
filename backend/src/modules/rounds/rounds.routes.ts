import { Router } from 'express';
import { generalLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { FOUNDER_ROLES, requireRole } from '../../middleware/requireRole.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './rounds.controller.js';
import * as schema from './rounds.schema.js';

export const roundsRouter = Router();

roundsRouter.use(requireAuth, generalLimit);

// Creating needs a founder-side user. Every other route has a round id, so the service finds the
// round's org and checks the org permission (EDITOR to change) there.
roundsRouter.post('/', requireRole(FOUNDER_ROLES), validate(schema.roundSchema), controller.create);
roundsRouter.get('/:id', controller.get);
roundsRouter.patch('/:id', validate(schema.patchRoundSchema), controller.update);
roundsRouter.post('/:id/open', controller.open);
roundsRouter.post('/:id/close', controller.close);
roundsRouter.put('/:id/fund-usage', validate(schema.fundUsageSchema), controller.saveFundUsage);
