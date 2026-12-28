import { afterAll, inject, vi } from 'vitest';

// Set the worker's URL before importing anything that initializes the API pool.
const url = inject('testDatabaseUrl');
if (!url) throw new Error('Missing isolated PostgreSQL database.');
vi.stubEnv('DATABASE_URL', url);

const { pool } = await import('../src/database/client.js');
afterAll(async () => {
  await pool.end();
});
