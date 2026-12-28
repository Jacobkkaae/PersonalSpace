import Fastify from 'fastify';
import { registerOriginProtection } from './auth/origin.js';
import { authRoutes } from './auth/routes.js';
import cookie from '@fastify/cookie';
import { sql } from 'drizzle-orm';
import { recipeRoutes } from './recipes/routes.js';
import { database } from './database/client.js';
import 'dotenv/config';

const server = Fastify({
  logger: true,
});

server.decorateRequest('user', null);

await registerOriginProtection(server, process.env.WEB_ORIGIN ?? 'http://localhost:5173');
await server.register(cookie);
await server.register(authRoutes);
await server.register(recipeRoutes);

server.get('/health', async () => {
  return { status: 'ok' };
});

server.get('/health/database', async () => {
  await database.execute(sql`select 1`);

  return { status: 'ok' };
});

const port = Number(process.env.API_PORT ?? 3000);

try {
  await server.listen({
    host: process.env.API_HOST ?? '127.0.0.1',
    port,
  });
} catch (error) {
  server.log.error(error);
  process.exit(1);
}
