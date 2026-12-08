import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DeleteButton from '../../../components/DeleteButton';
import RowActionsMenu, {
  rowActionsMenuItemClassName,
} from '../../../components/RowActionsMenu';
import { formatUnitPrice } from '../../products/utils/unitPricing';
import type { IngredientPriceBest } from '../hooks/useIngredientPriceOverview';
import type { Ingredient } from '../types';

type IngredientRowProps = {
  ingredient: Ingredient;
  showActions: boolean;
  hidden?: boolean;
  disabled?: boolean;
  productCount: number;
  priceCount: number;
  bestPrice?: IngredientPriceBest;
  priceOverviewLoading?: boolean;
  priceOverviewError?: string | null;
  showAddProductHint?: boolean;
  onEdit?: (ingredient: Ingredient) => void;
  onDelete?: (id: string) => Promise<void>;
};

export default function IngredientRow({
  ingredient,
  showActions,
  productCount,
  priceCount,
  bestPrice,
  priceOverviewLoading = false,
  priceOverviewError = null,
  showAddProductHint = false,
  hidden = false,
  disabled = false,
  onEdit,
  onDelete,
}: IngredientRowProps) {
  const navigate = useNavigate();
  const [isDeleting, setIsDeleting] = useState(false);
  const isDisabled = disabled || isDeleting;
  const detailPath = `/ingredients/${ingredient.ingredientId}`;

  const handleDelete = async () => {
    if (!onDelete || disabled || isDeleting) return;

    setIsDeleting(true);

    try {
      await onDelete(ingredient.ingredientId);
    } finally {
      setIsDeleting(false);
    }
  };

  const details = [
    ingredient.category?.name,
    productCount > 0
      ? `${productCount} ${productCount === 1 ? 'product' : 'products'}`
      : null,
    bestPrice?.storeName,
  ].filter(Boolean);

  return (
    <li
      hidden={hidden}
      onClick={(event) => {
        if (
          isDisabled ||
          event.defaultPrevented ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.altKey ||
          (event.target instanceof Element &&
            event.target.closest(
              'button, a, input, select, textarea, dialog, [data-row-actions]',
            ))
        ) {
          return;
        }

        void navigate(detailPath);
      }}
      className={`group flex items-center gap-3 border-t border-border px-4 py-4 transition-colors first:rounded-t-xl first:border-t-0 last:rounded-b-xl sm:gap-4 sm:px-5 ${
        isDisabled
          ? ''
          : 'cursor-pointer hover:bg-butter/10 focus-within:bg-butter/10'
      }`}
    >
      <div className="min-w-0 shrink">
        <Link
          to={detailPath}
          aria-disabled={isDisabled || undefined}
          tabIndex={isDisabled ? -1 : undefined}
          onClick={(event) => {
            if (isDisabled) event.preventDefault();
          }}
          className="inline-flex max-w-full items-center gap-2 rounded font-serif text-lg font-medium leading-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <span className="truncate">{ingredient.name}</span>
          <span
            aria-hidden="true"
            className="-translate-x-1 text-sm text-muted opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100 motion-reduce:transition-none"
          >
            →
          </span>
        </Link>
        {details.length > 0 && (
          <p className="mt-0.5 truncate text-xs text-muted">
            {details.join(' · ')}
          </p>
        )}
      </div>

      <span aria-hidden="true" className="receipt-leader self-center" />

      <div className="shrink-0 text-right">
        {priceOverviewError ? (
          <span className="text-sm text-muted">Prices unavailable</span>
        ) : priceOverviewLoading ? (
          <span className="font-mono text-sm text-muted">…</span>
        ) : bestPrice ? (
          <>
            <span className="block font-mono text-base font-medium tabular-nums text-ink">
              {formatUnitPrice(bestPrice)}
            </span>
            <span className="block text-[11px] uppercase tracking-wide text-muted">
              best price
            </span>
          </>
        ) : priceCount > 0 ? (
          <span className="text-sm text-muted">Price recorded</span>
        ) : (
          <>
            <span className="block text-sm font-medium text-amber-800">
              No price yet
            </span>
            {showAddProductHint && !isDisabled && (
              <span className="block text-xs text-muted">Add a product</span>
            )}
          </>
        )}
      </div>

      {showActions && (
        <div className="-mr-2 shrink-0">
          {onEdit || onDelete ? (
            <RowActionsMenu
              label={`More actions for ${ingredient.name}`}
              disabled={isDisabled}
            >
              {(close) => (
                <>
                  {onEdit && (
                    <button
                      type="button"
                      className={rowActionsMenuItemClassName}
                      onClick={() => {
                        close();
                        onEdit(ingredient);
                      }}
                    >
                      Edit
                    </button>
                  )}
                  {onDelete && (
                    <DeleteButton
                      itemName={ingredient.name}
                      disabled={isDisabled}
                      onDelete={handleDelete}
                      triggerClassName={`${rowActionsMenuItemClassName} text-red-700 hover:bg-red-50`}
                    />
                  )}
                </>
              )}
            </RowActionsMenu>
          ) : (
            <span className="block w-9" aria-hidden="true" />
          )}
        </div>
      )}
    </li>
  );
}
