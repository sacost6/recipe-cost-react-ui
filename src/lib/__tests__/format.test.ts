import { describe, expect, it } from 'vitest';
import {
  formatKitchenQuantity,
  formatMoney,
  formatStoreLabel,
  formatUnitPrice,
  parseQuantity,
} from '../format';

describe('formatMoney', () => {
  it('formats numbers and API decimal strings with two fraction digits', () => {
    expect(formatMoney(3.78)).toBe('$3.78');
    expect(formatMoney('3.5')).toBe('$3.50');
    expect(formatMoney(0)).toBe('$0.00');
    expect(formatMoney(1234.5)).toBe('$1,234.50');
  });

  it('uses the currency symbol, never a code prefix', () => {
    expect(formatMoney('3.78', 'USD')).toBe('$3.78');
    expect(formatMoney(3.78, 'EUR')).toBe('€3.78');
  });

  it('falls back to USD for a missing or unknown currency code', () => {
    expect(formatMoney(3.78, null)).toBe('$3.78');
    expect(formatMoney(3.78, '')).toBe('$3.78');
    expect(formatMoney(3.78, 'NOT-A-CODE')).toBe('$3.78');
  });

  it('shows a dash for missing or non-numeric amounts', () => {
    expect(formatMoney(null)).toBe('—');
    expect(formatMoney(undefined)).toBe('—');
    expect(formatMoney('')).toBe('—');
    expect(formatMoney('abc')).toBe('—');
    expect(formatMoney(Number.NaN)).toBe('—');
  });
});

describe('formatUnitPrice', () => {
  it('keeps more fraction digits for small amounts', () => {
    expect(
      formatUnitPrice({ amount: 0.0018, currencyCode: 'USD', unitLabel: 'g' }),
    ).toBe('$0.0018/g');
    expect(
      formatUnitPrice({ amount: 0.25, currencyCode: 'USD', unitLabel: 'mL' }),
    ).toBe('$0.25/mL');
    expect(
      formatUnitPrice({
        amount: 0.000123,
        currencyCode: 'USD',
        unitLabel: 'g',
      }),
    ).toBe('$0.000123/g');
  });

  it('rounds amounts of a dollar or more to cents', () => {
    expect(
      formatUnitPrice({ amount: 1.256, currencyCode: 'USD', unitLabel: 'ea' }),
    ).toBe('$1.26/ea');
  });

  it('uses the currency symbol for other currencies', () => {
    expect(
      formatUnitPrice({ amount: 0.5, currencyCode: 'EUR', unitLabel: 'g' }),
    ).toBe('€0.50/g');
  });
});

describe('formatStoreLabel', () => {
  const store = {
    retailer: { name: 'Kroger' },
    addressLine1: '1 Main St',
    city: 'Cincinnati',
    stateCode: 'OH',
  };

  it('names the retailer and city in the short form', () => {
    expect(formatStoreLabel(store, 'short')).toBe('Kroger · Cincinnati, OH');
  });

  it('adds the street address in the long form', () => {
    expect(formatStoreLabel(store, 'long')).toBe(
      'Kroger · 1 Main St, Cincinnati, OH',
    );
  });

  it('leaves out missing parts', () => {
    expect(formatStoreLabel({ ...store, stateCode: null }, 'short')).toBe(
      'Kroger · Cincinnati',
    );
    expect(
      formatStoreLabel({ ...store, addressLine1: '', stateCode: null }, 'long'),
    ).toBe('Kroger · Cincinnati');
    expect(
      formatStoreLabel({ ...store, city: '', stateCode: null }, 'short'),
    ).toBe('Kroger');
  });
});

describe('parseQuantity', () => {
  it.each([
    ['2', 2],
    ['1.5', 1.5],
    ['0,5', 0.5],
    ['.5', 0.5],
    ['1/3', 1 / 3],
    ['1 1/2', 1.5],
    ['1½', 1.5],
    ['1 ½', 1.5],
    ['½', 0.5],
    ['¾', 0.75],
    ['2⅔', 2 + 2 / 3],
    ['  3  ', 3],
    ['1 / 4', 0.25],
    ['1⁄8', 0.125],
    ['0', 0],
  ])('reads %j as %d', (input, expected) => {
    expect(parseQuantity(input)).toBeCloseTo(expected, 10);
  });

  it.each([
    '',
    '   ',
    'abc',
    '1/0',
    '1 1/0',
    '-1',
    '1.2.3',
    '1,5,0',
    '½½',
    '2 cups',
  ])('rejects %j', (input) => {
    expect(parseQuantity(input)).toBeNull();
  });
});

describe('formatKitchenQuantity', () => {
  it.each([
    [0.5, '½'],
    [0.25, '¼'],
    [0.75, '¾'],
    [0.125, '⅛'],
    [1 / 3, '⅓'],
    [2 / 3, '⅔'],
    [1.5, '1½'],
    [2.333, '2⅓'],
    [3.67, '3⅔'],
  ])('shows %d as %j', (value, expected) => {
    expect(formatKitchenQuantity(value)).toBe(expected);
  });

  it('matches a fraction within 0.01, and not beyond', () => {
    expect(formatKitchenQuantity(1.509)).toBe('1½');
    expect(formatKitchenQuantity(1.49)).toBe('1½');
    expect(formatKitchenQuantity(1.52)).toBe('1.52');
  });

  it('shows whole numbers without a fraction', () => {
    expect(formatKitchenQuantity(2)).toBe('2');
    expect(formatKitchenQuantity(0)).toBe('0');
    expect(formatKitchenQuantity(2.004)).toBe('2');
    expect(formatKitchenQuantity(2.996)).toBe('3');
    expect(formatKitchenQuantity(1000)).toBe('1000');
  });

  it('falls back to a trimmed decimal', () => {
    expect(formatKitchenQuantity(1.2)).toBe('1.2');
    expect(formatKitchenQuantity(1.37)).toBe('1.37');
    expect(formatKitchenQuantity(0.4)).toBe('0.4');
    expect(formatKitchenQuantity(2.456)).toBe('2.46');
  });

  it('keeps tiny amounts below 1 from reading as zero', () => {
    expect(formatKitchenQuantity(0.004)).toBe('0.004');
  });

  it('shows a dash for a non-finite value', () => {
    expect(formatKitchenQuantity(Number.NaN)).toBe('—');
    expect(formatKitchenQuantity(Number.POSITIVE_INFINITY)).toBe('—');
  });

  it('reads back through parseQuantity', () => {
    for (const value of [0.5, 1.5, 2 / 3, 1.37, 1000, 0.004]) {
      expect(parseQuantity(formatKitchenQuantity(value))).toBeCloseTo(value, 2);
    }
  });
});
