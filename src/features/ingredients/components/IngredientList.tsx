import type { Ingredient } from '../types';
import IngredientRow from './IngredientRow';
import IngredientEmptyState from './IngredientEmptyState';
import { useAuth } from '../../users/AuthContext';
import { useProductContext } from '../../products/ProductContext';
import type { IngredientPriceBest } from '../hooks/useIngredientPriceOverview';
import { matchesCategoryFilter } from '../utils/categoryFilter';

interface IngredientListProps {
  ingredients: Ingredient[];
  search: string;
  categoryFilter: string;
  priceCountByIngredient: ReadonlyMap<string, number>;
  bestPriceByIngredient: ReadonlyMap<string, IngredientPriceBest>;
  priceOverviewLoading: boolean;
  priceOverviewError: string | null;
  disabled?: boolean;
  onDelete?: (id: string) => Promise<void>;
  onEdit?: (ingredient: Ingredient) => void;
  onAddIngredient?: () => void;
}

export default function IngredientList({
  ingredients,
  search,
  categoryFilter,
  priceCountByIngredient,
  bestPriceByIngredient,
  priceOverviewLoading,
  priceOverviewError,
  disabled = false,
  onDelete,
  onEdit,
  onAddIngredient,
}: IngredientListProps) {
  const { user } = useAuth();
  const { products, isLoading, error } = useProductContext();

  const productCounts = new Map<string, number>();

  for (const product of products) {
    const current = productCounts.get(product.ingredientId) ?? 0;
    productCounts.set(product.ingredientId, current + 1);
  }

  const normalizedSearch = search.trim().toLowerCase();

  function matchesFilters(ingredient: Ingredient): boolean {
    const matchesName = ingredient.name
      .toLowerCase()
      .includes(normalizedSearch);

    return matchesName && matchesCategoryFilter(ingredient, categoryFilter);
  }

  const visibleCount = ingredients.filter(matchesFilters).length;
  const isFiltering = normalizedSearch !== '' || categoryFilter !== '';
  const showActions = Boolean(onEdit || onDelete);

  if (ingredients.length === 0) {
    return <IngredientEmptyState onAdd={onAddIngredient} disabled={disabled} />;
  }

  return (
    <section
      aria-label="Ingredient list"
      className="w-full min-w-0 max-w-full space-y-3"
    >
      {isFiltering && (
        <p role="status" className="font-mono text-xs text-muted">
          Showing {visibleCount} of {ingredients.length}{' '}
          {ingredients.length === 1 ? 'ingredient' : 'ingredients'}
        </p>
      )}

      {visibleCount === 0 && (
        <div className="rounded-xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted">
          No ingredients match your search and filters.
        </div>
      )}

      <ul
        hidden={visibleCount === 0}
        className="receipt-offset-shadow w-full min-w-0 max-w-full rounded-xl border border-border bg-surface"
      >
        {ingredients.map((ingredient) => {
          const id = ingredient.ingredientId;
          const canManage = user !== null && ingredient.userId === user.userId;
          const productCount = productCounts.get(id) ?? 0;

          return (
            <IngredientRow
              key={id}
              ingredient={ingredient}
              showActions={showActions}
              productCount={productCount}
              priceCount={priceCountByIngredient.get(id) ?? 0}
              bestPrice={bestPriceByIngredient.get(id)}
              priceOverviewLoading={priceOverviewLoading}
              priceOverviewError={priceOverviewError}
              showAddProductHint={
                user !== null &&
                !isLoading &&
                error === null &&
                productCount === 0
              }
              hidden={!matchesFilters(ingredient)}
              disabled={disabled}
              onEdit={canManage ? onEdit : undefined}
              onDelete={canManage ? onDelete : undefined}
            />
          );
        })}
      </ul>
    </section>
  );
}
