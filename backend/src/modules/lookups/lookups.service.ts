import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { redis } from '../../lib/redis.js';

// The lookup tables only change when the seed runs, so one hour is plenty
const CACHE_SECONDS = 3600;

// Answers from Redis when it can. If Redis is down the database answers, so a lookup never fails because of the cache.
async function cached<T>(name: string, load: () => Promise<T>): Promise<T> {
  const key = `lookups:${name}`;
  try {
    const hit = await redis.get(key);
    if (hit) return JSON.parse(hit) as T;
  } catch (error) {
    logger.warn({ err: error, key }, 'lookup cache read failed');
  }
  const rows = await load();
  try {
    await redis.set(key, JSON.stringify(rows), 'EX', CACHE_SECONDS);
  } catch (error) {
    logger.warn({ err: error, key }, 'lookup cache write failed');
  }
  return rows;
}

// Sub-sectors are rows with a parentId. The page builds the tree from the flat list.
export function listSectors() {
  return cached('sectors', () =>
    prisma.sector.findMany({
      select: { id: true, name: true, parentId: true },
      orderBy: { name: 'asc' },
    }),
  );
}

export function listStages() {
  return cached('stages', () =>
    prisma.stage.findMany({
      select: { id: true, code: true, label: true, sortOrder: true },
      orderBy: { sortOrder: 'asc' },
    }),
  );
}

export function listLocations() {
  return cached('locations', () =>
    prisma.location.findMany({
      select: { id: true, state: true, city: true },
      orderBy: [{ state: 'asc' }, { city: 'asc' }],
    }),
  );
}

export function listDocTypes() {
  return cached('doc-types', () =>
    prisma.docType.findMany({
      select: { id: true, code: true, label: true },
      orderBy: { label: 'asc' },
    }),
  );
}
