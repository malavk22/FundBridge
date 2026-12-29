import { Redis } from 'ioredis';
import { env } from '../config/env.js';
import { logger } from './logger.js';

export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  enableOfflineQueue: false, // fail fast when Redis is down
  maxRetriesPerRequest: 1,
  retryStrategy: (attempt) => Math.min(attempt * 1000, 10000),
});

redis.on('error', (error) => logger.warn({ err: error.message }, 'redis error'));
