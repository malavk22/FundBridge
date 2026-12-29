export const TEST_DB_PORT = 54329;

// connection_limit=1: the in-memory database accepts one connection at a time.
// pgbouncer=true: no named prepared statements, because every test file has its own Prisma
// client but they all share that one connection, and their statement names would clash.
export const TEST_DB_URL = `postgresql://postgres:postgres@127.0.0.1:${TEST_DB_PORT}/postgres?sslmode=disable&connection_limit=1&pgbouncer=true`;
