import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse } from 'dotenv';

import { checkReceipt } from './receipt.js';
import { type Candidate, recognize, UnusableDraftError } from './recognize.js';
import { compareReceipt, folder, readSamples, remainingImages } from './samples.js';

const args = process.argv.slice(2);
const batches = new Map<string, Candidate>([
  ['--remaining', 'luna'],
  ['--mini', 'mini'],
  ['--terra', 'terra'],
]);
const batch = args.length > 0;
const candidate = batch ? batches.get(args[0]) : 'luna';
if (args.length > 1 || !candidate) {
  throw new Error('Use receipts:scan, receipts:batch, receipts:mini or receipts:terra');
}
const images = batch ? remainingImages(await readdir(folder), candidate) : ['06.png'];
const samples = await readSamples();

// Validate the whole selection before making the first paid request.
const jobs = images.map((image) => {
  const sample = samples.find((item) => item.images.includes(image));
  if (!sample || checkReceipt(sample.expected).differenceOre !== 0) {
    throw new Error('Missing or unbalanced reference for ' + image);
  }
  return { image, expected: sample.expected };
});
for (const { image } of jobs) {
  const file = await stat(resolve(folder, image));
  if (!file.isFile() || !file.size) throw new Error('Missing or empty sample: ' + image);
}

if (!jobs.length) {
  console.log('No remaining samples for ' + candidate + '. No requests sent.');
} else {
  const apiKey = parse(await readFile('.env')).OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error('Missing OPENAI_API_KEY in the root .env file');

  // Run sequentially. Save each outcome before moving on; never retry automatically.
  for (const { image, expected } of jobs) {
    const started = performance.now();
    const png = await readFile(resolve(folder, image));
    const stem = image.slice(0, -4) + '-' + candidate + '-' + Date.now();
    let result;
    try {
      result = await recognize(png, apiKey, candidate);
    } catch (error) {
      const elapsedMs = Math.round(performance.now() - started);
      const message = error instanceof Error ? error.message : 'Scan failed';
      const failure = { image, candidate, elapsedMs, message };
      await writeFile(
        resolve(folder, stem + '-failed.json'),
        JSON.stringify(failure, null, 2) + '\n',
        { flag: 'wx' },
      );
      console.error(image, elapsedMs + ' ms', message);
      process.exitCode = 1;
      // Bad drafts are specific to an image. Stop on service, network or account failures.
      if (error instanceof UnusableDraftError) continue;
      break;
    }

    const checks = checkReceipt(result.draft);
    const elapsedMs = Math.round(performance.now() - started);
    const comparison = compareReceipt(expected, result.draft);
    const report = { image, elapsedMs, ...result, checks, comparison };

    const filename = stem + '.json';
    await writeFile(resolve(folder, filename), JSON.stringify(report, null, 2) + '\n', {
      flag: 'wx',
    });
    console.log('Private report:', filename);
    console.log(result.model, elapsedMs + ' ms', 'estimated USD', result.costUsd.toFixed(7));
    console.log('Total (øre):', result.draft.totalOre, 'Expected:', expected.totalOre);
    console.log('Entries:', result.draft.entries.length, 'Expected:', expected.entries.length);
    console.log('Matching amounts by position:', comparison.matchingAmounts);
    if (!batch) {
      console.log(result.usage);
      console.log('Checks:', checks);
      console.table(comparison.differences);
    }
  }
}
