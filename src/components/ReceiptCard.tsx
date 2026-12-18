import { useId } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

type ReceiptCardPadding = 'default' | 'none' | 'bar' | 'roomy';

type ReceiptCardProps = Omit<ComponentPropsWithoutRef<'section'>, 'title'> & {
  /**
   * `receipt` (scalloped bottom edge) is for summaries and totals only.
   * `plain` is for editing screens and sidebars.
   */
  variant?: 'receipt' | 'plain';
  /** Serif card heading; it also labels the section. */
  title?: ReactNode;
  /**
   * `none` for a list container whose rows pad themselves, `bar` for a
   * one-line bar, `roomy` for the main dashboard panel.
   */
  padding?: ReceiptCardPadding;
  children: ReactNode;
};

const variantClassNames = {
  // receipt-paper draws the scalloped edge 8px below the box, so the card
  // keeps `relative`, has no bottom border and no rounding.
  receipt:
    'receipt-paper receipt-offset-shadow relative border-x border-t border-border bg-surface',
  plain: 'receipt-offset-shadow rounded-xl border border-border bg-surface',
} as const;

const paddingClassNames: Record<ReceiptCardPadding, string> = {
  default: 'p-5 sm:p-6',
  none: '',
  bar: 'px-4 py-3',
  roomy: 'p-5 sm:p-8',
};

export default function ReceiptCard({
  variant = 'plain',
  title,
  padding = 'default',
  className = '',
  children,
  ...sectionProps
}: ReceiptCardProps) {
  const titleId = useId();
  const labelledBy =
    title && !sectionProps['aria-label'] && !sectionProps['aria-labelledby']
      ? titleId
      : sectionProps['aria-labelledby'];

  return (
    <section
      {...sectionProps}
      aria-labelledby={labelledBy}
      className={[
        variantClassNames[variant],
        paddingClassNames[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {title && (
        <h2
          id={titleId}
          className="mb-3 mt-0 font-serif text-xl font-medium tracking-[-0.02em] text-text lining-nums"
        >
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}
