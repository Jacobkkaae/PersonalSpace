import cookie from '@fastify/cookie';
import Fastify, { type FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { registerOriginProtection } from './origin.js';
import { authRoutes } from './routes.js';
import { sessionCookieName } from './sessionCookie.js';
import {
  authenticateUser,
  createSession,
  deleteSession,
  getUserFromSessionToken,
} from './service.js';

vi.mock('./service.js', () => ({
  authenticateUser: vi.fn(),
  createSession: vi.fn(),
  deleteSession: vi.fn(),
  getUserFromSessionToken: vi.fn(),
}));

let server: FastifyInstance;
const origin = 'http://localhost:5173';
const email = 'owner@example.com';
const user = { id: 'user-id', email };
const cookies = { [sessionCookieName]: 'test-token' };

beforeEach(async () => {
  vi.resetAllMocks();
  server = Fastify();
  await registerOriginProtection(server, origin);
  await server.register(cookie);
  await server.register(authRoutes);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  await server.close();
});

describe('POST /auth/login', () => {
  const password = 'test-password';

  function login(body: unknown, remoteAddress = '127.0.0.1') {
    return server.inject({
      method: 'POST',
      url: '/auth/login',
      remoteAddress,
      headers: body === undefined ? { origin } : { origin, 'content-type': 'application/json' },
      payload: JSON.stringify(body),
    });
  }

  it('limits login requests per IP for one minute without blocking other routes', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.mocked(authenticateUser).mockResolvedValue(null);
    const credentials = { email, password };

    expect((await login({})).statusCode).toBe(400);
    for (let attempt = 2; attempt <= 10; attempt++) {
      expect((await login(credentials)).statusCode).toBe(401);
    }

    const blocked = await login(credentials);
    expect(blocked.statusCode).toBe(429);
    expect(Number(blocked.headers['retry-after'])).toBe(60);
    expect(blocked.json().error).toBe('Too many login attempts. Try again in a minute.');
    expect(authenticateUser).toHaveBeenCalledTimes(9);
    expect(createSession).not.toHaveBeenCalled();
    expect(blocked.cookies).toHaveLength(0);

    expect((await login(credentials, '192.0.2.1')).statusCode).toBe(401);
    expect((await server.inject({ method: 'GET', url: '/auth/me' })).statusCode).toBe(401);
    const logout = await server.inject({
      method: 'POST',
      url: '/auth/logout',
      headers: { origin },
    });
    expect(logout.statusCode).toBe(200);

    vi.setSystemTime(Date.now() + 60_000);
    expect((await login(credentials)).statusCode).toBe(401);
  });

  it.each([
    { reason: 'missing body', body: undefined },
    { reason: 'null body', body: null },
    { reason: 'array body', body: [] },
    { reason: 'missing email', body: { password } },
    { reason: 'missing password', body: { email } },
    { reason: 'non-string email', body: { email: 123, password } },
    { reason: 'non-string password', body: { email, password: ['secret'] } },
    { reason: 'blank email', body: { email: '  ', password } },
    { reason: 'invalid email format', body: { email: 'owner@', password } },
    { reason: 'empty password', body: { email, password: '' } },
  ])('rejects $reason before authentication', async ({ body }) => {
    const response = await login(body);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: 'Invalid login data.' });
    expect(authenticateUser).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
    expect(response.cookies).toHaveLength(0);
  });

  it('returns a generic 401 without creating a session for incorrect credentials', async () => {
    vi.mocked(authenticateUser).mockResolvedValue(null);

    const response = await login({ email, password: 'wrong' });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Invalid email or password.' });
    expect(authenticateUser).toHaveBeenCalledWith(email, 'wrong');
    expect(createSession).not.toHaveBeenCalled();
    expect(response.cookies).toHaveLength(0);
  });

  it.each([true, false])(
    'trims only the email and sets the cookie with COOKIE_SECURE=%s',
    async (secure) => {
      vi.stubEnv('COOKIE_SECURE', String(secure));
      vi.mocked(authenticateUser).mockResolvedValue(user);
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.mocked(createSession).mockResolvedValue({
        token: 'test-token',
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      });

      const response = await login({ email: `  ${email}  `, password: '  test-password  ' });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ user });
      expect(authenticateUser).toHaveBeenCalledWith(email, '  test-password  ');
      expect(createSession).toHaveBeenCalledWith(user.id);
      expect(response.cookies).toMatchObject([
        {
          name: sessionCookieName,
          value: 'test-token',
          httpOnly: true,
          sameSite: 'Lax',
          path: '/',
          maxAge: 30 * 24 * 60 * 60,
        },
      ]);
      expect(Boolean(response.cookies[0].secure)).toBe(secure);
    },
  );
});

describe('GET /auth/me', () => {
  it('returns the user associated with the session token', async () => {
    vi.mocked(getUserFromSessionToken).mockResolvedValue({ user, renewedUntil: null });

    const response = await server.inject({ method: 'GET', url: '/auth/me', cookies });

    expect(getUserFromSessionToken).toHaveBeenCalledWith('test-token');
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ user });
  });

  it('rejects a missing cookie without looking up a session', async () => {
    const response = await server.inject({ method: 'GET', url: '/auth/me' });

    expect(getUserFromSessionToken).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Not authenticated.' });
  });

  it('rejects a token when the service finds no active session (unknown or expired)', async () => {
    vi.mocked(getUserFromSessionToken).mockResolvedValue(null);

    const response = await server.inject({ method: 'GET', url: '/auth/me', cookies });

    expect(getUserFromSessionToken).toHaveBeenCalledWith('test-token');
    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Not authenticated.' });
  });
});

describe('POST /auth/logout', () => {
  it.each([true, false])(
    'deletes the session and clears the cookie with COOKIE_SECURE=%s',
    async (secure) => {
      vi.stubEnv('COOKIE_SECURE', String(secure));

      const response = await server.inject({
        method: 'POST',
        url: '/auth/logout',
        cookies,
        headers: { origin },
      });

      expect(deleteSession).toHaveBeenCalledWith('test-token');
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ status: 'ok' });
      expect(response.cookies).toMatchObject([
        {
          name: sessionCookieName,
          value: '',
          maxAge: 0,
          path: '/',
          httpOnly: true,
          sameSite: 'Lax',
        },
      ]);
      expect(Boolean(response.cookies[0].secure)).toBe(secure);
    },
  );

  it('succeeds without a cookie and skips session deletion', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/auth/logout',
      headers: { origin },
    });

    expect(deleteSession).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
    expect(response.cookies).toMatchObject([{ name: sessionCookieName, value: '', maxAge: 0 }]);
  });
});
