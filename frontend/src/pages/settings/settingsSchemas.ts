import { z } from 'zod';
import { newPassword } from '../auth/authSchemas';

// Same rules as the backend schemas. The server checks again.
export const nameSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(100, 'Use at most 100 characters'),
});

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword,
    repeat: z.string(),
  })
  .refine((form) => form.newPassword === form.repeat, {
    path: ['repeat'],
    message: 'The passwords are not the same',
  });

// Turning two-factor on and off both ask for these
export const totpFormSchema = z.object({
  password: z.string().min(1, 'Enter your password'),
  code: z.string().regex(/^\d{6}$/, 'Enter the 6 digit code'),
});

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
  permission: z.enum(['OWNER', 'EDITOR', 'VIEWER']),
});

export type NameForm = z.infer<typeof nameSchema>;
export type PasswordForm = z.infer<typeof passwordSchema>;
export type TotpForm = z.infer<typeof totpFormSchema>;
export type InviteForm = z.infer<typeof inviteSchema>;
