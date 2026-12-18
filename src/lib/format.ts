const currencyFormatters = new Map<string, Intl.NumberFormat>();

function currencyFormatter(
  currencyCode: string,
  maximumFractionDigits = 2,
): Intl.NumberFormat {
  const key = `${currencyCode}:${maximumFractionDigits}`;
  let formatter = currencyFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits,
    });
    currencyFormatters.set(key, formatter);
  }
  return formatter;
}

/** Formats with the given currency, or as USD if the code is missing or unknown. */
function formatCurrencyAmount(
  value: number,
  currencyCode: string | null | undefined,
  maximumFractionDigits = 2,
): string {
  try {
    return currencyFormatter(
      currencyCode || 'USD',
      maximumFractionDigits,
    ).format(value);
  } catch {
    return currencyFormatter('USD', maximumFractionDigits).format(value);
  }
}

/**
 * Formats an amount as money with two fraction digits: "$3.78".
 * Accepts numeric strings (API decimals). Returns "—" for null, undefined,
 * empty or non-numeric input.
 */
export function formatMoney(
  amount: number | string | null | undefined,
  currencyCode: string | null | undefined = 'USD',
): string {
  if (amount === null || amount === undefined || amount === '') return '—';
  const value = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(value)) return '—';
  return formatCurrencyAmount(value, currencyCode);
}

export interface UnitPrice {
  amount: number;
  currencyCode: string;
  /** The base unit the amount is per: "g", "mL" or "ea". */
  unitLabel: string;
}

/**
 * Formats a price per base unit: "$0.0018/g", "$1.25/ea". Small amounts keep
 * more fraction digits so cheap ingredients don't all read "$0.00".
 */
export function formatUnitPrice(unitPrice: UnitPrice): string {
  const { amount } = unitPrice;
  const maximumFractionDigits = amount >= 1 ? 2 : amount >= 0.001 ? 4 : 6;
  return `${formatCurrencyAmount(
    amount,
    unitPrice.currencyCode,
    maximumFractionDigits,
  )}/${unitPrice.unitLabel}`;
}

/** The store fields a label needs; a StoreLocation fits. */
export interface StoreLabelSource {
  retailer: { name: string };
  addressLine1: string;
  city: string;
  stateCode: string | null;
}

export type StoreLabelForm = 'short' | 'long';

/**
 * Names a store for reading.
 * - short: "Kroger · Cincinnati, OH", for summaries and one-store contexts.
 * - long: "Kroger · 1 Main St, Cincinnati, OH", where stores of one retailer in
 *   one city must be told apart, such as a store picker.
 */
export function formatStoreLabel(
  store: StoreLabelSource,
  form: StoreLabelForm,
): string {
  const place = [
    form === 'long' ? store.addressLine1 : null,
    store.city,
    store.stateCode,
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(', ');
  return [store.retailer.name.trim(), place].filter(Boolean).join(' · ');
}

const UNICODE_FRACTIONS: Record<string, number> = {
  '½': 1 / 2,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '¼': 1 / 4,
  '¾': 3 / 4,
  '⅕': 1 / 5,
  '⅖': 2 / 5,
  '⅗': 3 / 5,
  '⅘': 4 / 5,
  '⅙': 1 / 6,
  '⅚': 5 / 6,
  '⅛': 1 / 8,
  '⅜': 3 / 8,
  '⅝': 5 / 8,
  '⅞': 7 / 8,
};
const FRACTION_CHARS = Object.keys(UNICODE_FRACTIONS).join('');

const DECIMAL = /^(\d+(?:[.,]\d*)?|[.,]\d+)$/;
const SIMPLE_FRACTION = /^(\d+)\/(\d+)$/;
const MIXED_FRACTION = /^(\d+)\s+(\d+)\/(\d+)$/;
const UNICODE_FRACTION = new RegExp(`^(\\d+)?\\s*([${FRACTION_CHARS}])$`);

/**
 * Reads a kitchen quantity: "2", "1.5", "0,5", "1/3", "1 1/2", "1½" or "½".
 * A comma is a decimal separator, never a thousands separator. Returns null
 * for blank, negative or unreadable input, and for a zero denominator.
 */
export function parseQuantity(input: string): number | null {
  const text = input
    .trim()
    .replace(/⁄/g, '/')
    .replace(/\s*\/\s*/g, '/');
  if (!text) return null;

  if (DECIMAL.test(text)) {
    return Number(text.replace(',', '.'));
  }

  const simple = SIMPLE_FRACTION.exec(text);
  if (simple) {
    return divide(Number(simple[1]), Number(simple[2]));
  }

  const mixed = MIXED_FRACTION.exec(text);
  if (mixed) {
    const fraction = divide(Number(mixed[2]), Number(mixed[3]));
    return fraction === null ? null : Number(mixed[1]) + fraction;
  }

  const unicode = UNICODE_FRACTION.exec(text);
  if (unicode) {
    return Number(unicode[1] ?? 0) + UNICODE_FRACTIONS[unicode[2]];
  }

  return null;
}

function divide(numerator: number, denominator: number): number | null {
  return denominator === 0 ? null : numerator / denominator;
}
