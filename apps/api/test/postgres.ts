import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    testDatabaseUrl: string;
  }
}

async function prepareDatabase(connectionString: string) {
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 1000 });
  try {
    // The container can publish its port before PostgreSQL accepts connections.
    const deadline = Date.now() + 30_000;
    for (;;) {
      try {
        await pool.query('select 1');
        break;
      } catch (error) {
        if (Date.now() >= deadline) throw error;
        await delay(250);
      }
    }
    await migrate(drizzle(pool), { migrationsFolder: 'database/migrations' });
  } finally {
    await pool.end();
  }
}

export default async function setup(project: TestProject) {
  const password = randomBytes(24).toString('hex');
  const container = execFileSync(
    'docker',
    [
      'run',
      '--detach',
      '--rm',
      '--publish',
      '127.0.0.1::5432',
      '--tmpfs',
      '/var/lib/postgresql/data',
      '--env',
      'POSTGRES_PASSWORD',
      '--env',
      'POSTGRES_DB=personalspace_test',
      'postgres:16-alpine',
    ],
    { encoding: 'utf8', env: { ...process.env, POSTGRES_PASSWORD: password } },
  ).trim();

  function cleanup() {
    execFileSync('docker', ['rm', '--force', container]);
  }

  try {
    const address = execFileSync('docker', ['port', container, '5432/tcp'], {
      encoding: 'utf8',
    }).trim();
    if (!/^127\.0\.0\.1:\d+$/.test(address)) throw new Error('Unexpected test database address.');
    const url = `postgresql://postgres:${password}@${address}/personalspace_test`;
    await prepareDatabase(url);
    project.provide('testDatabaseUrl', url);
    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}
