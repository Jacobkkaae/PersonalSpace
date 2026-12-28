import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['apps/api/test/**/*.integration.ts'],
    globalSetup: ['apps/api/test/postgres.ts'],
    setupFiles: ['apps/api/test/setup.ts'],
  },
});
