import { z } from 'zod';

export const updateMeSchema = z.strictObject({ fullName: z.string().trim().min(2).max(100) });
