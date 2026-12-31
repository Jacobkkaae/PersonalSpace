import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'zod';

import { receiptSchema, type Receipt } from './receipt.js';
import type { Candidate } from './recognize.js';

export const folder = resolve('TestImages', 'benchmark');

const samplesSchema = z
  .array(
    z.strictObject({
      images: z.array(z.string().regex(/^[a-z0-9_-]+\.png$/i)).min(1),
      notes: z.string(),
      expected: receiptSchema,
    }),
  )
  .min(1);

export async function readSamples() {
  const raw = await readFile(resolve(folder, 'expected.json'), 'utf8');
  return samplesSchema.parse(JSON.parse(raw));
}

// Only Luna has a separate pilot. Each model skips its own recorded attempts.
export function remainingImages(files: string[], candidate: Candidate = 'luna') {
  const ids = ['01a', '01b', '02a', '02b', '03', '04', '05', '06', '07', '08'];
  return ids
    .filter((id) => candidate !== 'luna' || id !== '06')
    .filter(
      (id) =>
        !files.some(
          (file) => file.startsWith(id + '-' + candidate + '-') && file.endsWith('.json'),
        ),
    )
    .map((id) => id + '.png');
}

// Compare in print order. A skipped line can shift later positions, so report
// differences for manual review, not a purported number of corrections.
export function compareReceipt(expected: Receipt, actual: Receipt) {
  const differences: { field: string; expected: unknown; actual: unknown }[] = [];
  for (const field of ['store', 'date', 'time', 'currency', 'totalOre'] as const) {
    if (expected[field] !== actual[field]) {
      differences.push({ field, expected: expected[field], actual: actual[field] });
    }
  }

  let matchingAmounts = 0;
  for (let i = 0; i < Math.max(expected.entries.length, actual.entries.length); i++) {
    const reference = expected.entries[i];
    const draft = actual.entries[i];
    const label = 'Entry ' + (i + 1);
    if (!reference || !draft) {
      differences.push({
        field: label,
        expected: reference?.description,
        actual: draft?.description,
      });
      continue;
    }
    if (draft.amountOre !== null && reference.amountOre === draft.amountOre) matchingAmounts++;
    for (const field of [
      'description',
      'kind',
      'amountOre',
      'quantity',
      'unit',
      'unitPriceOre',
      'appliesTo',
      'category',
    ] as const) {
      if (reference[field] !== draft[field]) {
        differences.push({
          field: label + ' ' + field,
          expected: reference[field],
          actual: draft[field],
        });
      }
    }
  }
  return { matchingAmounts, differences };
}
