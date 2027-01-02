import { Router } from 'express';
import { currentUser } from '../../lib/currentUser.js';
import { generalLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import { updateMeSchema } from './me.schema.js';
import { getMe, updateMe } from './me.service.js';

export const meRouter = Router();

meRouter.get('/', requireAuth, generalLimit, async (req, res) => {
  res.json({ data: await getMe(currentUser(req).id) });
});

meRouter.patch('/', requireAuth, generalLimit, validate(updateMeSchema), async (req, res) => {
  res.json({ data: await updateMe(currentUser(req).id, req.body) });
});
