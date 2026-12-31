import type { Request, Response } from 'express';
import { currentUser } from '../../lib/currentUser.js';
import { uuidParam } from '../../lib/params.js';
import { contextFrom } from '../auth/auth.types.js';
import {
  getInvestorProfile,
  replacePreferences,
  saveInvestorProfile,
} from './investors.service.js';

// Controllers only read the request, call a service and send the answer.
// Permission checks happen before this, in requireOrgPermission.

export async function get(req: Request, res: Response) {
  res.json({ data: await getInvestorProfile(currentUser(req), uuidParam(req.params.id)) });
}

export async function save(req: Request, res: Response) {
  const orgId = uuidParam(req.params.id);
  res.json({
    data: await saveInvestorProfile(currentUser(req), orgId, req.body, contextFrom(req)),
  });
}

export async function savePreferences(req: Request, res: Response) {
  const orgId = uuidParam(req.params.id);
  const data = await replacePreferences(
    currentUser(req),
    orgId,
    req.body.preferences,
    contextFrom(req),
  );
  res.json({ data });
}
