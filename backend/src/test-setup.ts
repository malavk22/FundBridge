import { vi } from 'vitest';
import { TEST_DB_URL } from './test/testDb.js';

// Runs before every test file.
// The database URL must be set before the env file is loaded (existing values are kept).
const url = process.env.TEST_DATABASE_URL ?? TEST_DB_URL;
process.env.DATABASE_URL = url;
process.env.DATABASE_AUDIT_URL = url;
process.loadEnvFile(new URL('../../.env.example', import.meta.url));

// No real Redis or SMTP server in tests
vi.mock('./lib/redis.js', async () => await import('./test/fakeRedis.js'));
vi.mock('./lib/mailer.js', async () => await import('./test/mailbox.js'));
