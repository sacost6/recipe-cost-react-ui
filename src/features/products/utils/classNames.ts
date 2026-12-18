/**
 * One class string for every input, select and textarea (DESIGN.md §7.4).
 * 16px text on phones stops iOS zooming in on focus; 14px from `sm` up.
 * A control with `aria-invalid="true"` swaps to the red error border.
 */
export const control =
  'w-full rounded-lg border border-input-border bg-white px-3 py-2.5 text-base text-text placeholder:text-muted transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 aria-[invalid=true]:border-red-600 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm';

/** Alias for forms not yet moved onto `Field`, `Input` and `Select`. */
export const inputClassName = control;
