import type { Request, Response } from 'express';
import { currentUser } from '../../lib/currentUser.js';
import { uuidParam } from '../../lib/params.js';
import { contextFrom } from '../auth/auth.types.js';
import {
  acceptInvite,
  cancelInvite,
  createInvite,
  listInvites,
  previewInvite,
} from './invites.service.js';
import { listMembers, removeMember, updateMember } from './members.service.js';
import { createOrg, getPublicOrg, updateOrg } from './orgs.service.js';

// Controllers only read the request, call a service and send the answer.
// Permission checks happen before this, in requireOrgPermission.

export async function create(req: Request, res: Response) {
  res.status(201).json({ data: await createOrg(currentUser(req), req.body, contextFrom(req)) });
}

export async function get(req: Request, res: Response) {
  res.json({ data: await getPublicOrg(uuidParam(req.params.id)) });
}

export async function update(req: Request, res: Response) {
  res.json({ data: await updateOrg(uuidParam(req.params.id), req.body) });
}

export async function members(req: Request, res: Response) {
  res.json({ data: await listMembers(uuidParam(req.params.id)) });
}

export async function invite(req: Request, res: Response) {
  const orgId = uuidParam(req.params.id);
  res
    .status(201)
    .json({ data: await createInvite(currentUser(req), orgId, req.body, contextFrom(req)) });
}

export async function changeMember(req: Request, res: Response) {
  const orgId = uuidParam(req.params.id);
  const memberId = uuidParam(req.params.memberId);
  res.json({
    data: await updateMember(currentUser(req), orgId, memberId, req.body, contextFrom(req)),
  });
}

export async function deleteMember(req: Request, res: Response) {
  const orgId = uuidParam(req.params.id);
  const memberId = uuidParam(req.params.memberId);
  await removeMember(currentUser(req), orgId, memberId, contextFrom(req));
  res.status(204).end();
}

export async function previewInviteLink(req: Request, res: Response) {
  const token = String(req.params.token).slice(0, 200);
  res.json({ data: await previewInvite(token) });
}

export async function accept(req: Request, res: Response) {
  const token = String(req.params.token).slice(0, 200);
  res.json({ data: await acceptInvite(currentUser(req), token, contextFrom(req)) });
}

export async function invites(req: Request, res: Response) {
  res.json({ data: await listInvites(uuidParam(req.params.id)) });
}

export async function deleteInvite(req: Request, res: Response) {
  const orgId = uuidParam(req.params.id);
  await cancelInvite(currentUser(req), orgId, uuidParam(req.params.inviteId), contextFrom(req));
  res.status(204).end();
}
