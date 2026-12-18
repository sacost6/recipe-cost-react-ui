import { useState } from 'react';
import DeleteButton from '../../../components/DeleteButton';
import ListRow from '../../../components/ListRow';
import RowActionsMenu, {
  rowActionsMenuItemClassName,
} from '../../../components/RowActionsMenu';
import { formatUnitPrice } from '../../../lib/format';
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
  const [isDeleting, setIsDeleting] = useState(false);
  const isDisabled = disabled || isDeleting;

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

  const value = priceOverviewError ? (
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
  );

  const menu = !showActions ? undefined : onEdit || onDelete ? (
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
    // Keeps the price column aligned with rows that do have a menu.
    <span className="block w-9" aria-hidden="true" />
  );

  return (
    <ListRow
      to={`/ingredients/${ingredient.ingredientId}`}
      name={ingredient.name}
      meta={details.length > 0 ? details.join(' · ') : undefined}
      value={value}
      menu={menu}
      hidden={hidden}
      disabled={isDisabled}
    />
  );
}
