import { afterEach, expect, it, vi } from 'vitest';

import { estimateUsd, recognize } from './recognize.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

const usage = { input_tokens: 3000, output_tokens: 2000 };
const png = Buffer.from('fake image');

it('prices ordinary, cache-read and cache-write tokens without double counting', () => {
  expect(estimateUsd(usage)).toBeCloseTo(0.0013, 8);
  expect(
    estimateUsd({
      ...usage,
      input_tokens_details: { cached_tokens: 1000, cache_write_tokens: 500 },
    }),
  ).toBeCloseTo(0.0012225, 8);
});

it('posts a single inline image and reads structured output after reasoning', async () => {
  const draft = {
    store: 'Fictional store',
    date: null,
    time: null,
    currency: 'DKK',
    totalOre: null,
    entries: [],
    warnings: ['Cropped'],
  };
  const request = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({
      model: 'gpt-6-luna',
      status: 'completed',
      usage,
      output: [
        { type: 'reasoning' },
        { type: 'message', content: [{ type: 'output_text', text: JSON.stringify(draft) }] },
      ],
    }),
  );
  vi.stubGlobal('fetch', request);
  const result = await recognize(png, 'fake-key');
  expect(result.draft).toEqual(draft);
  expect(request).toHaveBeenCalledTimes(1);
  const [url, options] = request.mock.calls[0];
  expect(url).toBe('https://api.openai.com/v1/responses');
  const body = JSON.parse(String(options?.body));
  expect(body).toMatchObject({
    model: 'gpt-6-luna',
    store: false,
    max_output_tokens: 4096,
    text: {
      format: { strict: true, type: 'json_schema', schema: { additionalProperties: false } },
    },
  });
  expect(body.input[0].content[0].image_url).toBe(
    'data:image/png;base64,' + png.toString('base64'),
  );
  expect(options?.body).not.toContain('fake-key');
  expect(options?.body).not.toContain('Fictional store');
});

it.each([
  { candidate: 'mini', model: 'gpt-5.4-mini', cost: 0.010575 },
  { candidate: 'terra', model: 'gpt-6.1-terra', cost: 0.012175 },
] as const)(
  'changes only the requested model for $candidate and applies its rates',
  async ({ candidate, model, cost }) => {
    const request = vi.fn<typeof fetch>().mockImplementation(async () =>
      Response.json({
        model: 'mock-model',
        status: 'completed',
        usage: { ...usage, input_tokens_details: { cached_tokens: 1000, cache_write_tokens: 500 } },
        output: [
          {
            type: 'message',
            content: [
              {
                type: 'output_text',
                text: JSON.stringify({
                  store: null,
                  date: null,
                  time: null,
                  currency: null,
                  totalOre: null,
                  entries: [],
                  warnings: [],
                }),
              },
            ],
          },
        ],
      }),
    );
    vi.stubGlobal('fetch', request);
    await recognize(png, 'fake-key', 'luna');
    const result = await recognize(png, 'fake-key', candidate);
    const [pilot, comparison] = request.mock.calls.map(([, options]) =>
      JSON.parse(String(options?.body)),
    );
    expect(comparison).toEqual({ ...pilot, model });
    expect(result.costUsd).toBeCloseTo(cost, 8);
  },
);

it('does not retry HTTP errors or expose the provider message', async () => {
  const request = vi.fn().mockResolvedValue(
    Response.json(
      {
        error: { code: 'invalid_api_key', message: 'secret' },
      },
      { status: 401 },
    ),
  );
  vi.stubGlobal('fetch', request);
  await expect(recognize(png, 'secret')).rejects.toThrow(/^OpenAI HTTP 401: invalid_api_key$/);
  expect(request).toHaveBeenCalledTimes(1);
});

it.each(['incomplete', 'completed'])(
  'rejects unusable %s output with the estimated cost',
  async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          model: 'gpt-6-luna',
          status,
          usage,
          output: [{ type: 'message', content: [{ type: 'output_text', text: '{}' }] }],
        }),
      ),
    );
    await expect(recognize(png, 'fake-key')).rejects.toThrow(/estimated USD 0.0013000/);
  },
);
