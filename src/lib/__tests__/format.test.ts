import { describe, expect, it } from 'vitest';
import { formatMoney, formatUnitPrice } from '../format';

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
