import { describe, expect, it } from 'vitest';
import {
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
