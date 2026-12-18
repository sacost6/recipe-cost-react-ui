import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  /** Usually a `Button` that starts the first item. */
  action?: ReactNode;
  /** `compact` is the smaller version used inside a card. */
  size?: 'page' | 'compact';
  className?: string;
}

export default function EmptyState({
  title,
  description,
  action,
  size = 'page',
  className = '',
}: EmptyStateProps) {
  const isCompact = size === 'compact';

  return (
    <div
      className={`${
        isCompact
          ? 'rounded-lg border border-dashed border-border p-3'
          : 'flex flex-col items-center rounded-xl border border-dashed border-border bg-surface px-5 py-8 text-center'
      } ${className}`.trim()}
    >
      <p
        className={
          isCompact
            ? 'text-xs font-medium text-text'
            : 'text-sm font-medium text-text'
        }
      >
        {title}
      </p>
      {description && (
        <p
          className={
            isCompact ? 'mt-0.5 text-xs text-muted' : 'mt-1 text-sm text-muted'
          }
        >
          {description}
        </p>
      )}
      {action && <div className={isCompact ? 'mt-2' : 'mt-4'}>{action}</div>}
    </div>
  );
}
