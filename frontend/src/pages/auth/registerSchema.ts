import { z } from 'zod';
import { newPassword } from './authSchemas';

// Same rules as the backend (backend/src/modules/auth/auth.schema.ts). The server checks again.
export const registerSchema = z.object({
  accountType: z.enum(['FOUNDER', 'INVESTOR']),
  fullName: z.string().trim().min(2, 'Enter your full name').max(100, 'Name is too long'),
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
  password: newPassword,
  // A checkbox gives true or false. Only true passes, so the server always gets true.
  acceptedTerms: z
    .boolean()
    .refine((accepted) => accepted, 'You need to accept the terms to continue'),
});

export type RegisterForm = z.infer<typeof registerSchema>;
