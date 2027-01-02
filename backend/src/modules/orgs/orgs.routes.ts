import { Router } from 'express';
import { clientIp, generalLimit, rateLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { requireOrgPermission } from '../../middleware/requireOrgPermission.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './orgs.controller.js';
import * as schema from './orgs.schema.js';

export const orgsRouter = Router();
export const invitesRouter = Router();

// Each invite sends an email to any address, so it gets its own limit: 20 per hour per organisation
const inviteLimit = rateLimit({
  name: 'org-invite',
  limit: 20,
  windowSeconds: 60 * 60,
  keys: (req) => [String(req.params.id)],
});

// The preview needs no login, so it is limited by IP: 30 per 5 minutes stops token guessing
const previewLimit = rateLimit({
  name: 'invite-preview',
  limit: 30,
  windowSeconds: 5 * 60,
  keys: (req) => [clientIp(req)],
});

orgsRouter.use(requireAuth, generalLimit);

orgsRouter.post('/', validate(schema.createOrgSchema), controller.create);
orgsRouter.get('/:id', controller.get);
orgsRouter.patch(
  '/:id',
  requireOrgPermission('EDITOR'),
  validate(schema.updateOrgSchema),
  controller.update,
);

orgsRouter.get('/:id/members', requireOrgPermission('VIEWER'), controller.members);
orgsRouter.post(
  '/:id/invites',
  requireOrgPermission('OWNER'),
  inviteLimit,
  validate(schema.inviteSchema),
  controller.invite,
);
orgsRouter.patch(
  '/:id/members/:memberId',
  requireOrgPermission('OWNER'),
  validate(schema.updateMemberSchema),
  controller.changeMember,
);
orgsRouter.delete('/:id/members/:memberId', requireOrgPermission('OWNER'), controller.deleteMember);

invitesRouter.get('/:token/preview', previewLimit, controller.previewInviteLink);
invitesRouter.post('/:token/accept', requireAuth, generalLimit, controller.accept);

// The invites that are still open, for the settings page
orgsRouter.get('/:id/invites', requireOrgPermission('OWNER'), controller.invites);
orgsRouter.delete('/:id/invites/:inviteId', requireOrgPermission('OWNER'), controller.deleteInvite);
