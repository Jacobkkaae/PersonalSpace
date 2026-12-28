import cors from '@fastify/cors';
import type { FastifyInstance } from 'fastify';

export async function registerOriginProtection(server: FastifyInstance, webOrigin: string) {
  await server.register(cors, {
    origin: webOrigin,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  });

  // CORS controls response access. Reject untrusted writes before any route runs.
  server.addHook('onRequest', async (request, reply) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return;

    const origin = request.headers.origin;
    if (!origin || origin === 'null' || origin !== webOrigin) {
      return reply.code(403).send({ error: 'Invalid request origin.' });
    }
  });
}
