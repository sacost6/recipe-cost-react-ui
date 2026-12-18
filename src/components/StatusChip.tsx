import type { ReactNode } from 'react';

export type StatusTone = 'good' | 'attention' | 'neutral';

interface StatusChipProps {
  /** DESIGN.md §2.2: good (confirmed, linked), attention (no price, needs
   * density), neutral (optional, loading, unavailable). */
  tone?: StatusTone;
  /** `lg` is for a standalone status inside a card. */
  size?: 'sm' | 'lg';
  className?: string;
  children: ReactNode;
}

const toneClassNames: Record<StatusTone, string> = {
  good: 'bg-olive/10 text-olive',
  attention: 'bg-amber-100 text-amber-950',
  neutral: 'bg-background text-muted',
};

const sizeClassNames = {
  sm: 'px-2.5 py-1 text-xs',
  lg: 'px-3 py-1.5 text-sm',
} as const;

export default function StatusChip({
  tone = 'neutral',
  size = 'sm',
  className = '',
  children,
}: StatusChipProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${sizeClassNames[size]} ${toneClassNames[tone]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
