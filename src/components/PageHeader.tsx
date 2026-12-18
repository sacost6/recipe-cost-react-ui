import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: ReactNode;
  /** Small monospaced line of counts, e.g. "24 ingredients · 18 priced". */
  info?: ReactNode;
  /** One sentence on what the page is for. */
  description?: ReactNode;
  /** Buttons on the right; they wrap under the title on phones. */
  actions?: ReactNode;
  /** `detail` adds the bottom rule used on detail pages (DESIGN.md §7.1). */
  variant?: 'list' | 'detail';
  className?: string;
}

export default function PageHeader({
  title,
  info,
  description,
  actions,
  variant = 'list',
  className = '',
}: PageHeaderProps) {
  const isDetail = variant === 'detail';

  return (
    <header
      className={`flex flex-wrap justify-between gap-4 ${
        isDetail ? 'items-start border-b border-border pb-6' : 'items-center'
      } ${className}`.trim()}
    >
      <div className={isDetail ? 'flex min-w-0 flex-col gap-2' : 'min-w-0'}>
        <h1
          className={`${
            isDetail ? 'm-0' : 'mb-1 mt-0'
          } break-words font-serif text-4xl font-medium tracking-[-0.03em] text-text lining-nums`}
        >
          {title}
        </h1>
        {info && (
          <p className="font-mono text-xs tabular-nums text-muted sm:text-sm">
            {info}
          </p>
        )}
        {description && (
          <p
            className={
              isDetail
                ? 'max-w-2xl text-sm leading-relaxed text-muted'
                : 'mt-2 text-sm text-muted'
            }
          >
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}
