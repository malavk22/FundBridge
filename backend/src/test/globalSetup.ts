// Starts an in-memory Postgres (PGlite) once for the whole test run and applies every migration.
// Set TEST_DATABASE_URL to run the same tests against a real Postgres instead
// (its migrations must already be applied: prisma migrate deploy).
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEST_DB_PORT } from './testDb.js';

export async function setup() {
  if (process.env.TEST_DATABASE_URL) return undefined;

  const db = new PGlite({ extensions: { pg_trgm } });

  const migrationsDir = fileURLToPath(new URL('../../prisma/migrations', import.meta.url));
  const folders = readdirSync(migrationsDir)
    .filter((name) => statSync(join(migrationsDir, name)).isDirectory())
    .sort();
  for (const folder of folders) {
    await db.exec(readFileSync(join(migrationsDir, folder, 'migration.sql'), 'utf8'));
  }

  const server = new PGLiteSocketServer({ db, port: TEST_DB_PORT, host: '127.0.0.1' });
  await server.start();

  return async () => {
    await server.stop();
    await db.close();
  };
}
