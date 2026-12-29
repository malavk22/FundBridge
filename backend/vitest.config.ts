import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'prisma/**/*.test.ts'],
    setupFiles: ['src/test-setup.ts'],
    globalSetup: ['src/test/globalSetup.ts'],
    // The test database accepts one connection, so test files run one after another
    fileParallelism: false,
  },
});
