import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../../components/Button';
import DeleteButton from '../../../components/DeleteButton';
import EmptyState from '../../../components/EmptyState';
import ListRow from '../../../components/ListRow';
import Money from '../../../components/Money';
import RowActionsMenu, {
  rowActionsMenuItemClassName,
} from '../../../components/RowActionsMenu';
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

/** Cost per serving, or a lower bound from the priced lines when incomplete. */
function servingAmount(pricing: RecipePricingSummary): number | string | null {
  return pricing.isComplete
    ? pricing.costPerServing
    : Number(pricing.knownSubtotal) / pricing.servings;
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
      <section aria-label="Recipe list">
        <EmptyState
          title="No recipes yet"
          description="Start by adding ingredients, then create a recipe to organize them and track their costs."
          action={
            <Button to="/ingredients" variant="secondary">
              Go to ingredients
            </Button>
          }
        />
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
        <EmptyState title="No recipes match your search." />
      ) : (
        <ul className="receipt-offset-shadow w-full min-w-0 rounded-xl border border-border bg-surface">
          {visibleRecipes.map((recipe) => {
            const isDeleting = deletingRecipeId === recipe.recipeId;
            const rowDisabled = disabled || isDeleting;
            const pricing = pricingByRecipeId.get(recipe.recipeId);
            const pricedCount = pricing
              ? pricing.lineCount - pricing.missingLineCount
              : 0;

            const value = isLoadingPricing ? (
              <p role="status" className="text-sm text-muted">
                Loading…
              </p>
            ) : !hasStore ? (
              // `relative` lifts the link above the row's stretched link.
              <Link
                to="/stores?new=1"
                className="relative rounded text-sm font-medium text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Add a store
              </Link>
            ) : pricing ? (
              <>
                <p className="text-sm text-muted">
                  {pricing.isComplete ? '' : 'At least '}
                  <Money
                    amount={servingAmount(pricing)}
                    currencyCode={pricing.currencyCode}
                    className="text-base font-medium text-ink"
                  />
                  <span className="ml-1 text-xs">/ serving</span>
                </p>
                {!pricing.isComplete && (
                  <p className="font-mono text-xs tabular-nums text-muted">
                    {pricedCount} of {pricing.lineCount} priced
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-muted">Cost unavailable</p>
            );

            const menu =
              onEdit || onDelete ? (
                <RowActionsMenu
                  label={`More actions for ${recipe.name}`}
                  disabled={rowDisabled}
                >
                  {(close) => (
                    <>
                      {onEdit && (
                        <button
                          type="button"
                          className={rowActionsMenuItemClassName}
                          onClick={() => {
                            close();
                            onEdit(recipe);
                          }}
                        >
                          Edit recipe
                        </button>
                      )}
                      {onDelete && (
                        <DeleteButton
                          itemName={recipe.name}
                          disabled={rowDisabled}
                          onDelete={() => handleDelete(recipe.recipeId)}
                          triggerClassName={`${rowActionsMenuItemClassName} text-red-700 hover:bg-red-50`}
                        />
                      )}
                    </>
                  )}
                </RowActionsMenu>
              ) : undefined;

            return (
              <ListRow
                key={recipe.recipeId}
                to={`/recipes/${recipe.recipeId}`}
                name={recipe.name}
                meta={`${recipe.servings} ${recipe.servings === 1 ? 'serving' : 'servings'}${
                  recipe.description ? ` · ${recipe.description}` : ''
                }`}
                value={value}
                stackValueOnPhone
                menu={menu}
                disabled={rowDisabled}
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}
