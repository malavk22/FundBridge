import type { Request, Response } from 'express';
import { currentUser } from '../../lib/currentUser.js';
import { uuidParam } from '../../lib/params.js';
import { contextFrom } from '../auth/auth.types.js';
import type { ListResource } from './lists.config.js';
import { changeItem, listItems, listVersions } from './lists.service.js';

// Controllers only read the request, call a service and send the answer.
// One handler per kind of call, shared by all lists (the resource says which list).

export const list = (resource: ListResource) => async (req: Request, res: Response) => {
  res.json({ data: await listItems(currentUser(req), uuidParam(req.params.id), resource) });
};

export const create = (resource: ListResource) => async (req: Request, res: Response) => {
  const change = { action: 'CREATE', data: req.body } as const;
  const orgId = uuidParam(req.params.id);
  const data = await changeItem(currentUser(req), orgId, resource, change, contextFrom(req));
  res.status(201).json({ data });
};

export const update = (resource: ListResource) => async (req: Request, res: Response) => {
  const orgId = uuidParam(req.params.id);
  const change = { action: 'UPDATE', id: uuidParam(req.params.itemId), data: req.body } as const;
  const data = await changeItem(currentUser(req), orgId, resource, change, contextFrom(req));
  res.json({ data });
};

export const remove = (resource: ListResource) => async (req: Request, res: Response) => {
  const orgId = uuidParam(req.params.id);
  const change = { action: 'DELETE', id: uuidParam(req.params.itemId) } as const;
  await changeItem(currentUser(req), orgId, resource, change, contextFrom(req));
  res.status(204).end();
};

export async function versions(req: Request, res: Response) {
  res.json({ data: await listVersions(uuidParam(req.params.id)) });
}
