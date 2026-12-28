import type { FastifyReply, FastifyRequest } from 'fastify';

import { getUserFromSessionToken } from './service.js';
import { sessionCookieName, setSessionCookie } from './sessionCookie.js';

export type AuthenticatedUser = {
  id: string;
  email: string;
};

declare module 'fastify' {
  interface FastifyRequest {
    user: AuthenticatedUser | null;
  }
}

export async function requireAuthentication(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const sessionToken = request.cookies[sessionCookieName];

  if (!sessionToken) {
    request.user = null;

    await reply.code(401).send({
      error: 'Not authenticated.',
    });

    return;
  }

  const session = await getUserFromSessionToken(sessionToken);

  if (!session) {
    request.user = null;

    await reply.code(401).send({
      error: 'Not authenticated.',
    });

    return;
  }

  if (session.renewedUntil) {
    setSessionCookie(reply, sessionToken, session.renewedUntil);
  }
  request.user = session.user;
}
