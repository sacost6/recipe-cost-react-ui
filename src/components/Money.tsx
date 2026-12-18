import { formatMoney } from '../lib/format';

interface MoneyProps {
  /** A number or an API decimal string. Missing or non-numeric shows "—". */
  amount: number | string | null | undefined;
  currencyCode?: string | null;
  /** Size and color, e.g. "text-base font-medium text-ink" (DESIGN.md §3.4). */
  className?: string;
}

/**
 * A money amount with two fraction digits in monospaced tabular figures, so
 * decimals line up down a column.
 */
export default function Money({
  amount,
  currencyCode = 'USD',
  className = '',
}: MoneyProps) {
  return (
    <span className={`font-mono tabular-nums ${className}`.trim()}>
      {formatMoney(amount, currencyCode)}
    </span>
  );
}
