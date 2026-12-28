import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { recipeRoutes } from '../recipes/routes.js';
import { registerOriginProtection } from './origin.js';
import { authRoutes } from './routes.js';
import { sessionCookieName } from './sessionCookie.js';
import { authenticateUser, deleteSession, getUserFromSessionToken } from './service.js';

vi.mock('./service.js', () => ({
  authenticateUser: vi.fn(),
  createSession: vi.fn(),
  deleteSession: vi.fn(),
  getUserFromSessionToken: vi.fn(),
}));
vi.mock('../recipes/service.js', () => ({}));

describe('request origin protection', () => {
  const server = Fastify();
  const origin = 'https://app.example.com';

  beforeAll(async () => {
    await registerOriginProtection(server, origin);
    await server.register(cookie);
    await server.register(authRoutes);
    await server.register(recipeRoutes);
    server.patch('/future', async () => ({ status: 'ok' }));
  });

  afterAll(async () => {
    await server.close();
  });

  it.each([undefined, 'null', 'http://app.example.com', origin + ':8443', origin + '.other.test'])(
    'rejects login before authentication with origin %s',
    async (untrustedOrigin) => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/login',
        headers: untrustedOrigin ? { origin: untrustedOrigin } : {},
        payload: { email: 'owner@example.com', password: 'test-password' },
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({ error: 'Invalid request origin.' });
      expect(authenticateUser).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['POST', '/auth/logout'],
    ['POST', '/recipes'],
    ['PUT', '/recipes/123'],
    ['DELETE', '/recipes/123'],
    ['PATCH', '/future'],
  ] as const)('blocks cross-origin %s %s before session handling', async (method, url) => {
    const response = await server.inject({
      method,
      url,
      headers: { origin: 'https://other.example.com' },
      cookies: { [sessionCookieName]: 'test-token' },
    });

    expect(response.statusCode).toBe(403);
    expect(response.cookies).toHaveLength(0);
    expect(deleteSession).not.toHaveBeenCalled();
    expect(getUserFromSessionToken).not.toHaveBeenCalled();
  });

  it('accepts the configured origin but still requires authentication for recipes', async () => {
    const response = await server.inject({ method: 'POST', url: '/recipes', headers: { origin } });
    expect(response.statusCode).toBe(401);
  });

  it('allows HEAD without an origin', async () => {
    const response = await server.inject({ method: 'HEAD', url: '/auth/me' });
    expect(response.statusCode).toBe(401);
  });

  it('allows CORS preflight for the configured web origin', async () => {
    const response = await server.inject({
      method: 'OPTIONS',
      url: '/recipes/123',
      headers: { origin, 'access-control-request-method': 'DELETE' },
    });
    expect(response.statusCode).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(origin);
    expect(response.headers['access-control-allow-methods']).toContain('DELETE');
  });
});
