import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid request', details: error.issues },
    });
    return;
  }

  logger.error({ err: error }, 'unhandled error');
  const message = env.NODE_ENV === 'production' ? 'Something went wrong' : String(error.message);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message } });
};
