import { createHash } from 'node:crypto';
import cookie from '@fastify/cookie';
import { eq } from 'drizzle-orm';
import Fastify from 'fastify';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

import { registerOriginProtection } from '../src/auth/origin.js';
import * as passwords from '../src/auth/password.js';
import { authRoutes } from '../src/auth/routes.js';
import { createSession, createUser } from '../src/auth/service.js';
import { sessionCookieName } from '../src/auth/sessionCookie.js';
import { database } from '../src/database/client.js';
import { sessions } from '../src/database/schema.js';
import { recipeRoutes } from '../src/recipes/routes.js';

const server = Fastify();
const origin = 'http://localhost:5173';
const password = 'integration-test-only';
const dayMs = 24 * 60 * 60 * 1000;

beforeAll(async () => {
  server.decorateRequest('user', null);
  await registerOriginProtection(server, origin);
  await server.register(cookie);
  await server.register(authRoutes);
  await server.register(recipeRoutes);
});

afterAll(async () => {
  await server.close();
});

async function login(email: string) {
  const response = await server.inject({
    method: 'POST',
    url: '/auth/login',
    headers: { origin },
    payload: { email, password },
  });
  expect(response.statusCode).toBe(200);
  const token = response.cookies.find((cookie) => cookie.name === sessionCookieName)?.value;
  if (!token) throw new Error('Expected a session cookie.');
  return token;
}

function currentUser(token: string) {
  return server.inject({
    method: 'GET',
    url: '/auth/me',
    cookies: { [sessionCookieName]: token },
  });
}

async function storedSession(userId: string) {
  const [session] = await database.select().from(sessions).where(eq(sessions.userId, userId));
  return session;
}

it('renews at most daily through both session checks and protected recipe requests', async ({
  onTestFinished,
}) => {
  const user = await createUser('renewal@example.com', password);
  const { token } = await createSession(user.id);
  const initial = await storedSession(user.id);
  const start = initial.createdAt.getTime();
  expect(initial.expiresAt.getTime()).toBe(start + 30 * dayMs);

  vi.useFakeTimers({ toFake: ['Date'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  vi.setSystemTime(start + dayMs - 1);
  const early = await currentUser(token);
  expect(early.statusCode).toBe(200);
  expect(early.cookies).toHaveLength(0);
  expect((await storedSession(user.id)).expiresAt).toEqual(initial.expiresAt);

  vi.setSystemTime(start + dayMs);
  const renewed = await currentUser(token);
  expect(renewed.json()).toEqual({ user });
  expect(renewed.cookies).toMatchObject([
    {
      name: sessionCookieName,
      value: token,
      maxAge: 30 * 86400,
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
    },
  ]);
  expect((await storedSession(user.id)).expiresAt.getTime()).toBe(start + 31 * dayMs);

  vi.setSystemTime(start + 30 * dayMs);
  const recipes = await server.inject({
    method: 'GET',
    url: '/recipes',
    cookies: { [sessionCookieName]: token },
  });
  expect(recipes.statusCode).toBe(200);
  expect(recipes.cookies).toMatchObject([
    { name: sessionCookieName, value: token, maxAge: 30 * 86400 },
  ]);
  expect((await storedSession(user.id)).expiresAt.getTime()).toBe(start + 60 * dayMs);

  vi.setSystemTime(start + 60 * dayMs);
  const expired = await currentUser(token);
  expect(expired.statusCode).toBe(401);
  expect(expired.cookies).toHaveLength(0);
});

it('caps both the cookie and the session at 90 days even with continued use', async ({
  onTestFinished,
}) => {
  const user = await createUser('maximum@example.com', password);
  const { token } = await createSession(user.id);
  const start = (await storedSession(user.id)).createdAt.getTime();
  vi.useFakeTimers({ toFake: ['Date'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });

  for (const day of [25, 50, 75]) {
    vi.setSystemTime(start + day * dayMs);
    const response = await currentUser(token);
    expect(response.statusCode).toBe(200);
    expect(response.cookies[0].maxAge).toBe(Math.min(30, 90 - day) * 86400);
  }
  expect((await storedSession(user.id)).expiresAt.getTime()).toBe(start + 90 * dayMs);
  vi.setSystemTime(start + 89 * dayMs);
  const capped = await currentUser(token);
  expect(capped.statusCode).toBe(200);
  expect(capped.cookies).toHaveLength(0);

  vi.setSystemTime(start + 90 * dayMs);
  expect((await currentUser(token)).statusCode).toBe(401);
});

it('cleans up expired rows at login without removing active sessions', async () => {
  const user = await createUser('cleanup@example.com', password);
  const expired = await createSession(user.id);
  const active = await createSession(user.id);
  const expiredHash = createHash('sha256').update(expired.token).digest('hex');
  await database
    .update(sessions)
    .set({ expiresAt: new Date(0) })
    .where(eq(sessions.tokenHash, expiredHash));

  const fresh = await login(user.email);
  const rows = await database.select().from(sessions).where(eq(sessions.userId, user.id));
  expect(rows).toHaveLength(2);
  expect(rows.map((row) => row.tokenHash)).not.toContain(expiredHash);
  expect((await currentUser(active.token)).statusCode).toBe(200);
  expect((await currentUser(fresh)).statusCode).toBe(200);
});

it('stores a hash of the login token and resolves it to the correct user', async () => {
  const user = await createUser('session@example.com', password);
  const token = await login('Session@Example.com');
  const rows = await database.select().from(sessions).where(eq(sessions.userId, user.id));

  expect(rows).toHaveLength(1);
  expect(rows[0].tokenHash).toBe(createHash('sha256').update(token).digest('hex'));
  expect(rows[0].expiresAt.getTime()).toBeGreaterThan(Date.now());
  const response = await currentUser(token);
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ user });
  expect((await currentUser('unknown-token')).statusCode).toBe(401);
});

it('verifies a password once for both wrong passwords and unknown accounts', async ({
  onTestFinished,
}) => {
  const user = await createUser('rejected@example.com', password);
  const verify = vi.spyOn(passwords, 'verifyPassword');
  onTestFinished(() => verify.mockRestore());

  for (const email of [user.email, 'unknown@example.com']) {
    verify.mockClear();
    const response = await server.inject({
      method: 'POST',
      url: '/auth/login',
      headers: { origin },
      payload: { email, password: 'wrong-password' },
    });

    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify).toHaveBeenCalledWith(
      'wrong-password',
      expect.stringMatching(/^[a-f0-9]{32}:[a-f0-9]{128}$/),
    );
    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: 'Invalid email or password.' });
    expect(response.cookies).toHaveLength(0);
  }

  const rows = await database.select().from(sessions).where(eq(sessions.userId, user.id));
  expect(rows).toHaveLength(0);
});

it('rejects a previously valid session after its database expiry passes', async () => {
  const user = await createUser('expired@example.com', password);
  const token = await login(user.email);
  expect((await currentUser(token)).statusCode).toBe(200);

  await database
    .update(sessions)
    .set({ expiresAt: new Date(0) })
    .where(eq(sessions.userId, user.id));

  expect((await currentUser(token)).statusCode).toBe(401);
});

it('logout deletes only the current session and makes its old cookie unusable', async () => {
  const user = await createUser('logout@example.com', password);
  const token = await login(user.email);
  const otherToken = await login(user.email);

  const response = await server.inject({
    method: 'POST',
    url: '/auth/logout',
    headers: { origin },
    cookies: { [sessionCookieName]: token },
  });

  expect(response.statusCode).toBe(200);
  expect((await currentUser(token)).statusCode).toBe(401);
  expect((await currentUser(otherToken)).statusCode).toBe(200);
  const rows = await database.select().from(sessions).where(eq(sessions.userId, user.id));
  expect(rows).toHaveLength(1);
});
