import type { Request, Response } from 'express';
import { currentUser } from '../../lib/currentUser.js';
import { uuidParam } from '../../lib/params.js';
import { contextFrom } from '../auth/auth.types.js';
import type { ChildResource } from './portfolio.config.js';
import { changeItem, listItems } from './portfolio.service.js';

// Controllers only read the request, call a service and send the answer.
// One handler per kind of call, shared by the portfolio and the exits (the resource says which).

export const list = (resource: ChildResource) => async (req: Request, res: Response) => {
  res.json({ data: await listItems(currentUser(req), uuidParam(req.params.id), resource) });
};

export const create = (resource: ChildResource) => async (req: Request, res: Response) => {
  const change = { action: 'CREATE', data: req.body } as const;
  const orgId = uuidParam(req.params.id);
  const data = await changeItem(currentUser(req), orgId, resource, change, contextFrom(req));
  res.status(201).json({ data });
};

export const update = (resource: ChildResource) => async (req: Request, res: Response) => {
  const orgId = uuidParam(req.params.id);
  const change = { action: 'UPDATE', id: uuidParam(req.params.itemId), data: req.body } as const;
  const data = await changeItem(currentUser(req), orgId, resource, change, contextFrom(req));
  res.json({ data });
};

export const remove = (resource: ChildResource) => async (req: Request, res: Response) => {
  const orgId = uuidParam(req.params.id);
  const change = { action: 'DELETE', id: uuidParam(req.params.itemId) } as const;
  await changeItem(currentUser(req), orgId, resource, change, contextFrom(req));
  res.status(204).end();
};
