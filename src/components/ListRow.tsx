import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface ListRowProps {
  /** Detail page the whole row opens. */
  to: string;
  /** Row title. Wraps to two lines instead of truncating. */
  name: ReactNode;
  /** Secondary line under the name, e.g. "Oils · 2 products · Kroger". */
  meta?: ReactNode;
  /** Right-hand figure, e.g. a price with a small label under it. */
  value?: ReactNode;
  /** Below `sm`, put the value under the name instead of beside it. */
  stackValueOnPhone?: boolean;
  /** Usually a `RowActionsMenu`; it sits above the stretched link. */
  menu?: ReactNode;
  disabled?: boolean;
  hidden?: boolean;
}

/**
 * A ledger row inside `<ul className="receipt-offset-shadow rounded-xl border
 * border-border bg-surface">` (DESIGN.md §7.3). The name link is stretched
 * over the row, so a click anywhere opens the detail page and Ctrl-click or
 * middle-click opens it in a new tab.
 */
export default function ListRow({
  to,
  name,
  meta,
  value,
  stackValueOnPhone = false,
  menu,
  disabled = false,
  hidden = false,
}: ListRowProps) {
  return (
    <li
      hidden={hidden}
      className={`group relative flex items-center gap-3 border-t border-border px-4 py-4 transition-colors first:rounded-t-xl first:border-t-0 last:rounded-b-xl sm:gap-4 sm:px-5 ${
        disabled ? '' : 'hover:bg-butter/10 focus-within:bg-butter/10'
      }`}
    >
      <div
        className={`flex min-w-0 flex-1 ${
          stackValueOnPhone
            ? 'flex-col gap-1 sm:flex-row sm:items-center sm:gap-4'
            : 'items-center gap-3 sm:gap-4'
        }`}
      >
        <div
          className={
            stackValueOnPhone ? 'min-w-0' : 'min-w-0 flex-1 sm:flex-initial'
          }
        >
          <Link
            to={to}
            aria-disabled={disabled || undefined}
            tabIndex={disabled ? -1 : undefined}
            onClick={(event) => {
              if (disabled) event.preventDefault();
            }}
            className="inline-flex max-w-full items-center gap-2 rounded font-serif text-lg font-medium leading-tight text-ink after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="line-clamp-2 min-w-0 break-words">{name}</span>
            <span
              aria-hidden="true"
              className="shrink-0 -translate-x-1 text-sm text-muted opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100 motion-reduce:transition-none"
            >
              →
            </span>
          </Link>
          {meta && (
            <p className="mt-0.5 line-clamp-1 break-words text-xs text-muted">
              {meta}
            </p>
          )}
        </div>

        <span
          aria-hidden="true"
          className="receipt-leader hidden self-center sm:block"
        />

        {value && (
          <div
            className={`shrink-0 ${
              stackValueOnPhone ? 'text-left sm:text-right' : 'text-right'
            }`}
          >
            {value}
          </div>
        )}
      </div>

      {/* Positioned and later in the DOM than the link, so it paints above
          the stretched link without a z-index. A z-index here would trap the
          menu panel's own z-20 under the next row's menu. */}
      {menu && <div className="relative -mr-2 shrink-0">{menu}</div>}
    </li>
  );
}
