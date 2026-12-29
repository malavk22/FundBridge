import type { Request, RequestHandler } from 'express';
import { AppError } from '../lib/errors.js';
import { redis } from '../lib/redis.js';

type Options = {
  name: string;
  limit: number;
  windowSeconds: number;
  // One counter per key, for example the IP and the email
  keys: (req: Request) => string[];
};

// Fixed-window counter in Redis. Every call counts, not only failures.
export function rateLimit(options: Options): RequestHandler {
  return async (req, res, next) => {
    for (const key of options.keys(req)) {
      const redisKey = `rl:${options.name}:${key}`;
      const count = await redis.incr(redisKey);
      if (count === 1) await redis.expire(redisKey, options.windowSeconds);
      if (count > options.limit) {
        const wait = await redis.ttl(redisKey);
        res.set('Retry-After', String(Math.max(wait, 1)));
        throw new AppError(429, 'RATE_LIMITED', 'Too many requests, try again later');
      }
    }
    next();
  };
}

export const clientIp = (req: Request) => req.ip ?? 'unknown';

// 300 requests per 5 minutes per user (docs/06-security.md). Put it after requireAuth.
export const generalLimit = rateLimit({
  name: 'general',
  limit: 300,
  windowSeconds: 300,
  keys: (req) => [req.user?.id ?? clientIp(req)],
});
