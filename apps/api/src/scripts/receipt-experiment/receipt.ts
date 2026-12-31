import { z } from 'zod';

const text = z.string().trim().min(1);
const money = z.int().nullable();

// One entry per financial effect, in print order. No VAT, payment or summary rows.
const entrySchema = z.strictObject({
  description: text.nullable(),
  kind: z.enum(['purchase', 'return', 'discount', 'deposit', 'depositReturn', 'unknown']),
  amountOre: money,
  quantity: z.number().positive().multipleOf(0.001).nullable(),
  unit: text.nullable(),
  unitPriceOre: z.int().nonnegative().nullable(),
  // Interpretation, not transcription. One-based position in this receipt only.
  appliesTo: z.int().positive().nullable(),
  category: z.enum(['food', 'drink', 'non-food']).nullable(),
  warnings: z.array(text),
});

export const receiptSchema = z.strictObject({
  store: text.nullable(),
  date: z.iso.date().nullable(),
  time: z.iso.time({ precision: -1 }).nullable(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .nullable(),
  totalOre: money,
  entries: z.array(entrySchema),
  warnings: z.array(text),
});

export type Receipt = z.infer<typeof receiptSchema>;

// Keep an imperfect draft reviewable. Never alter an amount to make the total match.
export function checkReceipt(receipt: Receipt) {
  const { entries, totalOre } = receipt;
  const issues: string[] = [];
  const review = [...receipt.warnings];
  let sumOre: number | null = entries.length ? 0 : null;

  if (!entries.length) review.push('No financial entries');
  if (totalOre === null) review.push('Missing total');
  if (!receipt.store) review.push('Missing store');
  if (!receipt.date) review.push('Missing date');
  if (receipt.currency !== 'DKK') review.push('Unknown or non-DKK currency');

  for (const [index, entry] of entries.entries()) {
    const { kind, amountOre, quantity, unitPriceOre, appliesTo } = entry;
    const label = 'Entry ' + (index + 1) + ': ';
    for (const warning of entry.warnings) review.push(label + warning);
    if (!entry.description || kind === 'unknown') review.push(label + 'Unidentified entry');
    if ((kind === 'purchase' || kind === 'return') && !entry.category) {
      review.push(label + 'Uncategorized');
    }

    const target = appliesTo === null ? null : entries[appliesTo - 1];
    if (appliesTo !== null) {
      if (kind !== 'discount' || (target?.kind !== 'purchase' && target?.kind !== 'return')) {
        issues.push(label + 'Invalid discount link');
      }
    } else if (kind === 'discount') {
      review.push(label + 'Unallocated discount');
    }

    if (amountOre === null) {
      review.push(label + 'Missing amount');
      sumOre = null;
      continue;
    }
    // A linked discount on returned goods reverses the original saving.
    if (
      ((kind === 'purchase' || kind === 'deposit') && amountOre < 0) ||
      ((kind === 'return' || kind === 'depositReturn') && amountOre > 0) ||
      (kind === 'discount' && target?.kind === 'purchase' && amountOre > 0) ||
      (kind === 'discount' && target?.kind === 'return' && amountOre < 0)
    ) {
      issues.push(label + 'Unexpected sign');
    }
    if (quantity !== null && unitPriceOre !== null) {
      const thousandths = Math.round(quantity * 1000);
      if (Math.round((thousandths * unitPriceOre) / 1000) !== Math.abs(amountOre)) {
        issues.push(label + 'Quantity × unit price does not match amount');
      }
    }
    // Links never change the sum: each signed amount counts exactly once.
    if (sumOre !== null) sumOre += amountOre;
  }

  const differenceOre = sumOre === null || totalOre === null ? null : sumOre - totalOre;
  if (differenceOre !== null && differenceOre !== 0) issues.push('Total mismatch');
  return { sumOre, differenceOre, issues, review };
}
