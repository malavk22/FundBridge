import pino from 'pino';
import { pinoHttp } from 'pino-http';
import { env } from '../config/env.js';

// Secrets must never reach the logs: login tokens, cookies and tokens that travel in addresses.
export const logOptions = {
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      'req.query.token',
      'req.params.token',
    ],
    censor: '[Redacted]',
  },
};

// /api/v1/invites/<token>/accept and ...?token=<token> become [Redacted] in the logged address
export function redactUrl(url: string) {
  return url
    .replace(/(\/invites\/)[^/?#]+/, '$1[Redacted]')
    .replace(/([?&]token=)[^&#]*/g, '$1[Redacted]');
}

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : 'info',
  transport: env.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
  ...logOptions,
});

// One log line per request. The logger can be replaced so a test can read what is written.
export function requestLogger(log: pino.Logger = logger) {
  return pinoHttp({
    logger: log,
    serializers: { req: (req: { url: string }) => ({ ...req, url: redactUrl(req.url) }) },
  });
}
