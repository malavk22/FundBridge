import type { Request, Response } from 'express';
import { currentUser } from '../../lib/currentUser.js';
import { uuidParam } from '../../lib/params.js';
import { contextFrom } from '../auth/auth.types.js';
import { createRound, getRound, listRounds, updateRound } from './rounds.service.js';
import { closeRound, openRound } from './rounds.status.js';
import { replaceFundUsage } from './rounds.usage.js';

// Controllers only read the request, call a service and send the answer.
// The round routes have a round id in the address, so the org permission is checked in the service.

export async function create(req: Request, res: Response) {
  const data = await createRound(currentUser(req), req.body, contextFrom(req));
  res.status(201).json({ data });
}

export async function listForStartup(req: Request, res: Response) {
  res.json({ data: await listRounds(currentUser(req), uuidParam(req.params.id)) });
}

export async function get(req: Request, res: Response) {
  res.json({ data: await getRound(currentUser(req), uuidParam(req.params.id)) });
}

export async function update(req: Request, res: Response) {
  const id = uuidParam(req.params.id);
  res.json({ data: await updateRound(currentUser(req), id, req.body, contextFrom(req)) });
}

export async function open(req: Request, res: Response) {
  const id = uuidParam(req.params.id);
  res.json({ data: await openRound(currentUser(req), id, contextFrom(req)) });
}

export async function close(req: Request, res: Response) {
  const id = uuidParam(req.params.id);
  res.json({ data: await closeRound(currentUser(req), id, contextFrom(req)) });
}

export async function saveFundUsage(req: Request, res: Response) {
  const id = uuidParam(req.params.id);
  const data = await replaceFundUsage(currentUser(req), id, req.body.items, contextFrom(req));
  res.json({ data });
}
