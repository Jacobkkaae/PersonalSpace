import { afterEach, describe, expect, it, vi } from 'vitest';

import { SessionExpiredError } from './api';
import { login } from './auth';
import { createRecipe, deleteRecipe, getRecipe, listRecipes, updateRecipe } from './recipes';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('session expiry', () => {
  const input = {
    title: 'Soup',
    ingredients: [{ name: 'Beans' }],
    instructions: [{ text: 'Cook' }],
  };

  it.each([
    ['list', listRecipes],
    ['read', () => getRecipe('id')],
    ['create', () => createRecipe(input)],
    ['update', () => updateRecipe('id', input)],
    ['delete', () => deleteRecipe('id')],
  ] as const)('reports a 401 on recipe %s without retrying', async (_, request) => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 401 }));
    vi.stubGlobal('fetch', fetch);

    await expect(request()).rejects.toBeInstanceOf(SessionExpiredError);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('keeps ordinary recipe errors distinct from session expiry', async () => {
    const response = Response.json({ error: 'Recipe not found.' }, { status: 404 });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
    await expect(getRecipe('id')).rejects.toThrow('Recipe not found.');
  });

  it('treats a login 401 as incorrect credentials', async () => {
    const response = Response.json({ error: 'Invalid email or password.' }, { status: 401 });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
    await expect(login('owner@example.com', 'wrong')).rejects.toThrow('Invalid email or password.');
  });
});
