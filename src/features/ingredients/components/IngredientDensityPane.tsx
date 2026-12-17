import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
} from 'react';
import type { Ref } from 'react';
import type { Ingredient } from '../types';
import type { IngredientDensity } from '../types/densityTypes';
import { densityStatusChip } from '../utils/densityStatus';
import type { DensityStatus } from '../utils/densityStatus';
import IngredientDensityEditor from './IngredientDensityEditor';

export interface IngredientDensityPaneHandle {
  /** Opens the section and scrolls it into view. */
  open: () => void;
}

interface IngredientDensityPaneProps {
  ingredient: Ingredient;
  density: IngredientDensity | null;
  isLoading: boolean;
  loadError?: string | null;
  status: DensityStatus;
  /** Why density is or isn't needed, when the page knows more than the status. */
  reason: string | null;
  /** Open and scroll to the section on arrival, e.g. from a recipe link. */
  scrollIntoViewOnMount?: boolean;
  onDensityChange: (density: IngredientDensity | null) => void;
  ref?: Ref<IngredientDensityPaneHandle>;
}

// Shown when the page gives no more specific reason.
const statusCopy: Record<DensityStatus, string> = {
  checking: 'Checking whether your recipes need it…',
  confirmed: 'Recipes can mix cups or spoons with prices by weight.',
  default:
    "Using USDA's default, so recipes can mix cups or spoons with prices by weight.",
  needed: 'A recipe and a product mix volume and weight.',
  optional: 'Only needed when a recipe and a product mix volume and weight.',
  unknown: "Couldn't check whether your recipes need it right now.",
};

export default function IngredientDensityPane({
  ingredient,
  density,
  isLoading,
  loadError = null,
  status,
  reason,
  scrollIntoViewOnMount = false,
  onDensityChange,
  ref,
}: IngredientDensityPaneProps) {
  const headingId = useId();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const autoOpenedRef = useRef(false);

  const openAndScroll = useCallback(() => {
    const details = detailsRef.current;
    if (!details) return;
    details.open = true;
    window.requestAnimationFrame(() =>
      details.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  }, []);

  useImperativeHandle(ref, () => ({ open: openAndScroll }), [openAndScroll]);

  useEffect(() => {
    if (scrollIntoViewOnMount) openAndScroll();
  }, [openAndScroll, scrollIntoViewOnMount]);

  // Open once when the page works out that density is needed; leave the
  // section alone afterwards so a user who collapses it keeps it collapsed.
  useEffect(() => {
    if (status !== 'needed' || autoOpenedRef.current || !detailsRef.current) {
      return;
    }
    autoOpenedRef.current = true;
    detailsRef.current.open = true;
  }, [status]);

  const chip = densityStatusChip[status];

  return (
    <details
      ref={detailsRef}
      id="ingredient-density-section"
      aria-labelledby={headingId}
      className="group receipt-offset-shadow scroll-mt-24 rounded-xl border border-border bg-surface"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden sm:p-6">
        <div>
          <h2 id={headingId} className="mb-0 mt-0 font-serif text-xl text-text">
            Volume to weight conversion
          </h2>
          <p className="mt-1 text-sm text-muted">
            {reason ?? statusCopy[status]}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${chip.className}`}
        >
          {chip.label}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="density-chevron h-5 w-5 shrink-0 text-muted transition-transform motion-reduce:transition-none"
        >
          <path d="m9 5 7 7-7 7" />
        </svg>
      </summary>

      <div className="space-y-4 border-t border-border p-5 sm:p-6">
        <p className="text-sm text-muted">
          A density converts between cups or spoons and grams, so a recipe
          measured one way can be costed from a product sold the other way.
        </p>
        <IngredientDensityEditor
          ingredientId={ingredient.ingredientId}
          ingredientName={ingredient.name}
          density={density}
          isLoading={isLoading}
          loadError={loadError}
          onDensityChange={onDensityChange}
        />
      </div>
    </details>
  );
}
