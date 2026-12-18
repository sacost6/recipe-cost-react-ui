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
