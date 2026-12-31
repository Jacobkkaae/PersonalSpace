import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'zod';

import { checkReceipt, receiptSchema } from './receipt.js';

const samplesSchema = z
  .array(
    z.strictObject({
      images: z.array(z.string().regex(/^[a-z0-9_-]+\.png$/i)).min(1),
      notes: z.string(),
      expected: receiptSchema,
    }),
  )
  .min(1);

// Run from the repository root. Read only the explicit, private list, never the originals.
const folder = resolve('TestImages', 'benchmark');
const raw = await readFile(resolve(folder, 'expected.json'), 'utf8');
const samples = samplesSchema.parse(JSON.parse(raw));
const seen = new Set<string>();
let entryCount = 0;

for (const { images, expected } of samples) {
  for (const image of images) {
    const key = image.toLowerCase();
    if (seen.has(key)) throw new Error('Duplicate sample: ' + image);
    seen.add(key);
    const file = await stat(resolve(folder, image));
    if (!file.isFile() || !file.size) throw new Error('Missing or empty sample: ' + image);
  }

  const { issues, review, differenceOre } = checkReceipt(expected);
  if (differenceOre === null) issues.push('Cannot verify total');
  if (issues.length) process.exitCode = 1;
  entryCount += expected.entries.length;
  console.log(
    images.join(', '),
    expected.entries.length + ' entries;',
    issues.length ? issues.join('; ') : 'balanced;',
    review.length + (review.length === 1 ? ' review note' : ' review notes'),
  );
}
console.log(samples.length + ' receipts, ' + seen.size + ' photos, ' + entryCount + ' entries');
