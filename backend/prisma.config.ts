import { defineConfig } from 'prisma/config';

// The schema is split into many files in prisma/schema, but the migrations live in prisma/migrations.
// Without this file the Prisma CLI looks for the migrations next to the schema files.
export default defineConfig({
  schema: 'prisma/schema',
  migrations: { path: 'prisma/migrations' },
});
