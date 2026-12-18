import type { CategoryFilterOption } from '../utils/categoryFilter';

interface CategoryFilterChipsProps {
  options: CategoryFilterOption[];
  value: string;
  onChange: (value: string) => void;
}

export default function CategoryFilterChips({
  options,
  value,
  onChange,
}: CategoryFilterChipsProps) {
  return (
    <div
      role="group"
      aria-label="Filter by category"
      className="-mx-1 flex min-w-0 gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]"
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value || 'all'}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              isActive
                ? 'border-ink bg-ink text-surface'
                : 'border-border bg-surface text-text hover:border-input-border'
            }`}
          >
            {option.label}
            <span
              className={`font-mono text-xs tabular-nums ${
                isActive ? 'text-surface/70' : 'text-muted'
              }`}
            >
              {option.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
