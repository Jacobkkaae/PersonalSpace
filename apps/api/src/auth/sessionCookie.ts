import type { FastifyReply } from 'fastify';

export const sessionCookieName = 'personal_space_session';

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
  };
}

export function setSessionCookie(reply: FastifyReply, token: string, expiresAt: Date) {
  reply.setCookie(sessionCookieName, token, {
    ...sessionCookieOptions(),
    maxAge: Math.ceil((expiresAt.getTime() - Date.now()) / 1000),
  });
}
