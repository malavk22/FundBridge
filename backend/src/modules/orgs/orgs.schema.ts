import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const permission = z.enum(['OWNER', 'EDITOR', 'VIEWER']);
const notEmpty = (body: object) => Object.keys(body).length > 0;

const fields = {
  name: z.string().trim().min(2).max(100),
  website: z.url().max(200),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().min(1).max(100),
};

export const createOrgSchema = z.strictObject({
  name: fields.name,
  website: fields.website.optional(),
  city: fields.city.optional(),
  state: fields.state.optional(),
});

export const updateOrgSchema = z
  .strictObject({
    name: fields.name.optional(),
    website: fields.website.nullable().optional(),
    city: fields.city.nullable().optional(),
    state: fields.state.nullable().optional(),
  })
  .refine(notEmpty, { message: 'Send at least one field' });

export const inviteSchema = z.strictObject({ email, permission });

export const updateMemberSchema = z
  .strictObject({
    permission: permission.optional(),
    title: z.string().trim().min(1).max(100).nullable().optional(),
  })
  .refine(notEmpty, { message: 'Send at least one field' });
