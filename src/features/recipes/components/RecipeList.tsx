import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../../components/Button';
import DeleteButton from '../../../components/DeleteButton';
import RowActionsMenu, {
  rowActionsMenuItemClassName,
} from '../../../components/RowActionsMenu';
import { formatCurrency } from '../../ingredients/utils/formatters';
import type { Recipe, RecipePricingSummary } from '../types';

interface RecipeListProps {
  recipes: Recipe[];
  search: string;
  pricingByRecipeId?: ReadonlyMap<string, RecipePricingSummary>;
  isLoadingPricing?: boolean;
  hasStore?: boolean;
  disabled?: boolean;
  onDelete?: (id: Recipe['recipeId']) => Promise<void>;
  onEdit?: (recipe: Recipe) => void;
}

function formatPrice(pricing: RecipePricingSummary): string {
  const amount = pricing.isComplete
    ? pricing.costPerServing
    : (Number(pricing.knownSubtotal) / pricing.servings).toFixed(2);
  if (amount === null) return '—';
  const numeric = Number(amount);
  return Number.isFinite(numeric)
    ? formatCurrency(numeric)
    : amount;
}

export default function RecipeList({
  recipes,
  search,
  pricingByRecipeId = new Map(),
  isLoadingPricing = false,
  hasStore = true,
  disabled = false,
  onDelete,
  onEdit,
}: RecipeListProps) {
  const [deletingRecipeId, setDeletingRecipeId] = useState<string | null>(null);
  const normalizedSearch = search.trim().toLowerCase();
  const visibleRecipes = recipes.filter(
    (recipe) =>
      recipe.name.toLowerCase().includes(normalizedSearch) ||
      recipe.description?.toLowerCase().includes(normalizedSearch) === true,
  );

  async function handleDelete(recipeId: Recipe['recipeId']) {
    if (!onDelete || disabled || deletingRecipeId !== null) return;
    setDeletingRecipeId(recipeId);
    try {
      await onDelete(recipeId);
    } finally {
      setDeletingRecipeId(null);
    }
  }

  if (recipes.length === 0) {
    return (
      <section
        aria-label="Recipe list"
        className="rounded-xl border border-border bg-surface p-8 text-center"
      >
        <h2 className="text-lg font-semibold text-text">No recipes yet</h2>
        <p className="mt-2 text-sm text-muted">
          Start by adding ingredients, then create a recipe to organize them
          and track their costs.
        </p>
        <Button to="/ingredients" variant="secondary" className="mt-4">
          Go to ingredients
        </Button>
      </section>
    );
  }

  return (
    <section aria-label="Recipe list" className="w-full min-w-0 space-y-3">
      <p className="font-mono text-xs tabular-nums text-muted">
        Showing {visibleRecipes.length} of {recipes.length}{' '}
        {recipes.length === 1 ? 'recipe' : 'recipes'}
      </p>

      {visibleRecipes.length === 0 ? (
        <p className="text-sm text-muted">No recipes match your search.</p>
      ) : (
        <ul className="space-y-3">
          {visibleRecipes.map((recipe) => {
            const isDeleting = deletingRecipeId === recipe.recipeId;
            const rowDisabled = disabled || isDeleting;
            const pricing = pricingByRecipeId.get(recipe.recipeId);
            const pricedCount = pricing
              ? pricing.lineCount - pricing.missingLineCount
              : 0;
            return (
              <li
                key={recipe.recipeId}
                className="group rounded-xl border border-border bg-surface transition-colors hover:border-primary/40 hover:bg-green-50/30"
              >
                <div className="flex items-center gap-4 p-4 sm:p-5">
                  <Link
                    to={`/recipes/${recipe.recipeId}`}
                    aria-disabled={rowDisabled}
                    className={`min-w-0 flex-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${rowDisabled ? 'pointer-events-none opacity-50' : ''}`}
                  >
                    <h2 className="truncate text-lg font-semibold text-text">
                      {recipe.name}
                    </h2>
                    <p className="mt-1 line-clamp-1 text-sm text-muted">
                      {recipe.servings} {recipe.servings === 1 ? 'serving' : 'servings'}
                      {recipe.description ? ` · ${recipe.description}` : ''}
                    </p>
                  </Link>

                  <div className="shrink-0 text-right">
                    {isLoadingPricing ? (
                      <p role="status" className="text-sm text-muted">
                        Loading…
                      </p>
                    ) : !hasStore ? (
                      <Link
                        to="/stores?new=1"
                        className="text-sm font-medium text-primary underline"
                      >
                        Add a store
                      </Link>
                    ) : pricing ? (
                      <>
                        <p className="font-mono text-lg font-semibold tabular-nums text-text">
                          {pricing.isComplete ? '' : 'At least '}
                          {formatPrice(pricing)}
                          <span className="ml-1 text-xs font-normal text-muted">
                            / serving
                          </span>
                        </p>
                        {!pricing.isComplete && (
                          <p className="text-xs text-muted">
                            {pricedCount} of {pricing.lineCount} priced
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-muted">Cost unavailable</p>
                    )}
                  </div>

                  {(onEdit || onDelete) && (
                    <RowActionsMenu label={`More actions for ${recipe.name}`}>
                      {(close) => (
                        <>
                          {onEdit && (
                            <button
                              type="button"
                              className={rowActionsMenuItemClassName}
                              disabled={rowDisabled}
                              onClick={() => {
                                close();
                                onEdit(recipe);
                              }}
                            >
                              Edit recipe
                            </button>
                          )}
                          {onDelete && (
                            <div className="px-1 py-1">
                              <DeleteButton
                                itemName={recipe.name}
                                disabled={rowDisabled}
                                onDelete={() => handleDelete(recipe.recipeId)}
                              />
                            </div>
                          )}
                        </>
                      )}
                    </RowActionsMenu>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
