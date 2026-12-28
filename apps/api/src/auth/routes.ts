import rateLimit from '@fastify/rate-limit';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import { requireAuthentication } from './guard.js';
import { authenticateUser, createSession, deleteSession } from './service.js';
import { sessionCookieName, sessionCookieOptions, setSessionCookie } from './sessionCookie.js';

const loginInputSchema = z.object({
  email: z.string().trim().pipe(z.email()),
  password: z.string().min(1),
});

export const authRoutes: FastifyPluginAsync = async (server) => {
  await server.register(rateLimit, {
    global: false,
    errorResponseBuilder: (_request, { statusCode }) => ({
      statusCode,
      error: 'Too many login attempts. Try again in a minute.',
    }),
  });

  const loginOptions = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };
  server.post('/auth/login', loginOptions, async (request, reply) => {
    const result = loginInputSchema.safeParse(request.body);

    if (!result.success) {
      return reply.code(400).send({
        error: 'Invalid login data.',
      });
    }

    const { email, password } = result.data;
    const user = await authenticateUser(email, password);

    if (!user) {
      return reply.code(401).send({
        error: 'Invalid email or password.',
      });
    }

    const { token, expiresAt } = await createSession(user.id);
    setSessionCookie(reply, token, expiresAt);

    return {
      user: {
        id: user.id,
        email: user.email,
      },
    };
  });

  server.post('/auth/logout', async (request, reply) => {
    const sessionToken = request.cookies[sessionCookieName];

    if (sessionToken) {
      await deleteSession(sessionToken);
    }

    reply.clearCookie(sessionCookieName, sessionCookieOptions());

    return { status: 'ok' };
  });

  server.get('/auth/me', { preHandler: requireAuthentication }, async (request) => {
    return { user: request.user };
  });
};
