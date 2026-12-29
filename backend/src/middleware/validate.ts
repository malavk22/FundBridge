import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

// Checks the request body. A ZodError goes to the error handler, which answers 400.
export function validate(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
}
