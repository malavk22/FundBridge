import { z } from 'zod';
import { MIN_PASSWORD_LENGTH } from '../../lib/passwordStrength';

// Same rules as the backend (backend/src/modules/auth/auth.schema.ts). The server checks again.
export const registerSchema = z.object({
  accountType: z.enum(['FOUNDER', 'INVESTOR']),
  fullName: z.string().trim().min(2, 'Enter your full name').max(100, 'Name is too long'),
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`)
    .max(128, 'Password is too long'),
  acceptedTerms: z.literal(true, { error: 'You need to accept the terms to continue' }),
});

export type RegisterForm = z.input<typeof registerSchema>;
