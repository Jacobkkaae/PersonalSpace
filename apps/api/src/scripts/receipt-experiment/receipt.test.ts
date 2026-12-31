import { describe, expect, it } from 'vitest';

import { checkReceipt, receiptSchema, type Receipt } from './receipt.js';
import { compareReceipt, remainingImages } from './samples.js';

// Fictional examples only. Running the test suite never requires private receipts.
const purchase: Receipt['entries'][number] = {
  description: 'ÆBLER',
  kind: 'purchase',
  amountOre: 1263,
  quantity: 0.842,
  unit: 'kg',
  unitPriceOre: 1500,
  appliesTo: null,
  category: 'food',
  warnings: [],
};

const discount: Receipt['entries'][number] = {
  description: 'RABAT',
  kind: 'discount',
  amountOre: -200,
  quantity: null,
  unit: null,
  unitPriceOre: null,
  appliesTo: 1,
  category: null,
  warnings: [],
};

const receipt: Receipt = {
  store: 'Testbutik',
  date: '2026-12-01',
  time: '09:15',
  currency: 'DKK',
  totalOre: 1063,
  entries: [purchase, discount],
  warnings: [],
};

describe('receipt experiment', () => {
  it('schedules all ten Terra photos independently of earlier models and skips recorded attempts', () => {
    const files = ['06-luna-123.json', '01a-mini-123.json', '08-mini-456-failed.json'];
    const first = remainingImages(files, 'terra');
    expect(first).toHaveLength(10);
    expect(first).toContain('06.png');
    expect(
      remainingImages([...files, '06-terra-123.json', '08-terra-456-failed.json'], 'terra'),
    ).toEqual(first.filter((image) => image !== '06.png' && image !== '08.png'));
  });

  it('includes the pilot for mini and skips only previous mini attempts', () => {
    const files = ['06-luna-123.json', '01a-mini-123.json', '08-mini-456-failed.json'];
    expect(remainingImages(files, 'mini')).toEqual([
      '01b.png',
      '02a.png',
      '02b.png',
      '03.png',
      '04.png',
      '05.png',
      '06.png',
      '07.png',
    ]);
    expect(remainingImages(files, 'luna')).toHaveLength(9);
  });

  it('only schedules the nine follow-up photos, skipping previous attempts', () => {
    expect(remainingImages(['06.png', '09.png', 'expected.json'])).toEqual([
      '01a.png',
      '01b.png',
      '02a.png',
      '02b.png',
      '03.png',
      '04.png',
      '05.png',
      '07.png',
      '08.png',
    ]);
    expect(remainingImages(['01a-luna-123.json', '08-luna-456-failed.json'])).toEqual([
      '01b.png',
      '02a.png',
      '02b.png',
      '03.png',
      '04.png',
      '05.png',
      '07.png',
    ]);
  });

  it('compares fields and extra entries without relying on equal totals', () => {
    const result = compareReceipt(receipt, {
      ...receipt,
      date: null,
      entries: [{ ...purchase, category: 'non-food' }, discount, purchase],
    });
    expect(result.matchingAmounts).toBe(2);
    expect(result.differences.map((change) => change.field)).toEqual([
      'date',
      'Entry 1 category',
      'Entry 3',
    ]);
  });

  it('counts each printed amount once, including linked discounts', () => {
    expect(checkReceipt(receiptSchema.parse(receipt))).toEqual({
      sumOre: 1063,
      differenceOre: 0,
      issues: [],
      review: [],
    });
  });

  it('rejects invalid dates, fractional øre, missing fields and extra data', () => {
    for (const change of [
      { date: '2026-02-29' },
      { totalOre: 10.63 },
      { entries: [{ ...purchase, amountOre: 12.63 }] },
      { time: undefined },
      { paymentDetails: 'not requested' },
    ]) {
      expect(receiptSchema.safeParse({ ...receipt, ...change }).success).toBe(false);
    }
  });

  it('does not silently balance empty or incomplete receipts', () => {
    for (const entries of [[], [{ ...purchase, amountOre: null }, discount]]) {
      const result = checkReceipt(receiptSchema.parse({ ...receipt, entries }));
      expect(result.sumOre).toBeNull();
      expect(result.differenceOre).toBeNull();
      expect(result.review.length).toBeGreaterThan(0);
    }
    const result = checkReceipt({ ...receipt, totalOre: null });
    expect(result.sumOre).toBe(1063);
    expect(result.differenceOre).toBeNull();
  });

  it('rounds weighed items to the nearest øre, not whole units', () => {
    const entries = [{ ...purchase, quantity: 0.125, unitPriceOre: 1599, amountOre: 200 }];
    expect(checkReceipt({ ...receipt, entries, totalOre: 200 }).issues).toEqual([]);
  });

  it('accepts returned products with reversed savings and returned deposits', () => {
    const entries: Receipt['entries'] = [
      { ...purchase, kind: 'return', amountOre: -1263 },
      { ...discount, amountOre: 200 },
      { ...discount, kind: 'deposit', description: 'PANT', amountOre: 300, appliesTo: null },
      {
        ...discount,
        kind: 'depositReturn',
        description: 'RETURPANT',
        amountOre: -100,
        appliesTo: null,
      },
    ];
    expect(checkReceipt({ ...receipt, entries, totalOre: -863 }).issues).toEqual([]);
  });

  it('flags bad signs and price calculations even if the total matches', () => {
    const entries = [
      { ...purchase, amountOre: 863 },
      { ...discount, amountOre: 200 },
    ];
    const result = checkReceipt({ ...receipt, entries });
    expect(result.differenceOre).toBe(0);
    expect(result.issues).toEqual([
      'Entry 1: Quantity × unit price does not match amount',
      'Entry 2: Unexpected sign',
    ]);
  });

  it('keeps unallocated savings, repeated items and uncertainty visible', () => {
    const entries = [
      purchase,
      purchase,
      { ...discount, appliesTo: null, warnings: ['Faint print'] },
    ];
    const result = checkReceipt({ ...receipt, entries });
    expect(result.differenceOre).toBe(1263);
    expect(result.issues).toEqual(['Total mismatch']);
    expect(result.review).toEqual(['Entry 3: Faint print', 'Entry 3: Unallocated discount']);
  });

  it('flags discount links to themselves, another discount or a missing entry', () => {
    for (const appliesTo of [2, 3, 4]) {
      const entries = [purchase, { ...discount, appliesTo }, discount];
      expect(checkReceipt({ ...receipt, entries }).issues).toContain(
        'Entry 2: Invalid discount link',
      );
    }
  });
});
