import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { redis } from './lib/redis.js';

const app = createApp();

// The rate limits and lockout need Redis. If it is down, ioredis keeps retrying in the background.
redis.connect().catch((error) => logger.warn({ err: error.message }, 'redis not reachable yet'));

app.listen(env.PORT, () => {
  logger.info(`API listening on http://localhost:${env.PORT}`);
});
