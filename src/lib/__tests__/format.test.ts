import { describe, expect, it } from 'vitest';
import { formatMoney } from '../format';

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
