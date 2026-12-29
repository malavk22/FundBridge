import { z } from 'zod';
import { AppError } from './errors.js';

// A bad id in the URL is "not found", not a server error from the database
export function uuidParam(value: unknown): string {
  const result = z.uuid().safeParse(value);
  if (!result.success) throw new AppError(404, 'NOT_FOUND', 'Not found');
  return result.data;
}
