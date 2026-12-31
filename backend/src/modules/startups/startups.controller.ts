import type { Request, Response } from 'express';
import { currentUser } from '../../lib/currentUser.js';
import { uuidParam } from '../../lib/params.js';
import { contextFrom } from '../auth/auth.types.js';
import { getStartupProfile, updateSection, type Section } from './startups.service.js';

// Controllers only read the request, call a service and send the answer.
// Permission checks happen before this, in requireOrgPermission.

export async function get(req: Request, res: Response) {
  res.json({ data: await getStartupProfile(currentUser(req), uuidParam(req.params.id)) });
}

export function saveSection(section: Section) {
  return async (req: Request, res: Response) => {
    const orgId = uuidParam(req.params.id);
    res.json({
      data: await updateSection(currentUser(req), orgId, section, req.body, contextFrom(req)),
    });
  };
}
