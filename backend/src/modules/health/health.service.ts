import { HeadBucketCommand } from '@aws-sdk/client-s3';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { redis } from '../../lib/redis.js';
import { s3 } from '../../lib/s3.js';

type Status = 'up' | 'down';

// Gives up after 2 seconds so a dead service cannot hang /health.
async function check(test: () => Promise<unknown>): Promise<Status> {
  const timeout = new Promise((_resolve, reject) =>
    setTimeout(() => reject(new Error('timeout')), 2000),
  );
  try {
    await Promise.race([test(), timeout]);
    return 'up';
  } catch {
    return 'down';
  }
}

export async function checkHealth() {
  const [db, redisStatus, s3Status] = await Promise.all([
    check(() => prisma.$queryRaw`SELECT 1`),
    check(async () => {
      if (redis.status === 'wait') await redis.connect();
      await redis.ping();
    }),
    check(() => s3.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET }))),
  ]);

  const services = { db, redis: redisStatus, s3: s3Status };
  const ok = Object.values(services).every((status) => status === 'up');
  return { ok, services };
}
