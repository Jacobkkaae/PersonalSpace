import { randomUUID } from 'node:crypto';
import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { registerOriginProtection } from '../src/auth/origin.js';
import { sessionCookieName } from '../src/auth/sessionCookie.js';
import { createSession, createUser } from '../src/auth/service.js';
import { recipeRoutes } from '../src/recipes/routes.js';

const server = Fastify();
const headers = { origin: 'http://localhost:5173' };
const replacement = {
  title: 'Replacement',
  ingredients: [{ name: 'Rice' }],
  instructions: [{ text: 'Boil' }],
};

async function createAccount(name: string) {
  const user = await createUser(`${name}@example.com`, 'integration-test-only');
  const { token } = await createSession(user.id);
  const cookies = { [sessionCookieName]: token };
  return { id: user.id, cookies };
}

type Account = Awaited<ReturnType<typeof createAccount>>;

async function createRecipe(owner: Account, other: Account, title: string) {
  const response = await server.inject({
    method: 'POST',
    url: '/recipes',
    headers,
    cookies: owner.cookies,
    payload: {
      title,
      userId: other.id, // A client-supplied owner must never override the session.
      ingredients: [{ name: title }],
      instructions: [{ text: `Prepare ${title}` }],
    },
  });
  expect(response.statusCode).toBe(201);
  return response.json<{ id: string; userId: string; title: string }>();
}

type Fixture = {
  account: Account;
  recipe: Awaited<ReturnType<typeof createRecipe>>;
};

let alice: Fixture;
let bob: Fixture;

beforeAll(async () => {
  server.decorateRequest('user', null);
  await registerOriginProtection(server, headers.origin);
  await server.register(cookie);
  await server.register(recipeRoutes);

  const first = await createAccount('recipe-alice');
  const second = await createAccount('recipe-bob');
  alice = { account: first, recipe: await createRecipe(first, second, 'Soup') };
  bob = { account: second, recipe: await createRecipe(second, first, 'Bread') };
});

afterAll(async () => {
  await server.close();
});

it.each([
  ['GET', '/recipes'],
  ['POST', '/recipes'],
  ['GET', '/recipes/:id'],
  ['PUT', '/recipes/:id'],
  ['DELETE', '/recipes/:id'],
] as const)('requires authentication for %s %s', async (method, path) => {
  const response = await server.inject({
    method,
    url: path.replace(':id', alice.recipe.id),
    headers,
    payload: method === 'POST' || method === 'PUT' ? replacement : undefined,
  });
  expect(response.statusCode).toBe(401);
  expect(response.json()).toEqual({ error: 'Not authenticated.' });
});

it('assigns ownership from the session and lists only the signed-in user’s recipe', async () => {
  for (const { account, recipe } of [alice, bob]) {
    expect(recipe.userId).toBe(account.id);
    const response = await server.inject({
      method: 'GET',
      url: '/recipes',
      cookies: account.cookies,
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject([
      { id: recipe.id, userId: account.id, title: recipe.title },
    ]);
  }
});

it.each(['GET', 'PUT', 'DELETE'] as const)(
  'hides another user’s recipe from %s and leaves the original intact',
  async (method) => {
    for (const [owner, other] of [
      [alice, bob],
      [bob, alice],
    ]) {
      const url = `/recipes/${owner.recipe.id}`;
      const request = {
        method,
        headers,
        cookies: other.account.cookies,
        payload: method === 'PUT' ? replacement : undefined,
      };
      const denied = await server.inject({ ...request, url });
      const missing = await server.inject({ ...request, url: `/recipes/${randomUUID()}` });

      expect(denied.statusCode).toBe(404);
      expect(missing.statusCode).toBe(404);
      expect(denied.json()).toEqual({ error: 'Recipe not found.' });
      expect(denied.json()).toEqual(missing.json());

      const original = await server.inject({ method: 'GET', url, cookies: owner.account.cookies });
      expect(original.statusCode).toBe(200);
      expect(original.json()).toEqual(owner.recipe);
    }
  },
);
