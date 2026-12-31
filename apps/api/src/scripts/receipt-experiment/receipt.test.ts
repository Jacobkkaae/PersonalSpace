import { describe, expect, it } from 'vitest';

import { checkReceipt, receiptSchema, type Receipt } from './receipt.js';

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
