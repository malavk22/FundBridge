import { Router } from 'express';
import { currentUser } from '../../lib/currentUser.js';
import { generalLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { getMe } from './me.service.js';

export const meRouter = Router();

meRouter.get('/', requireAuth, generalLimit, async (req, res) => {
  res.json({ data: await getMe(currentUser(req).id) });
});
