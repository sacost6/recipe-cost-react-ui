import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../../../components/Button';
import type { StoreLocation } from '../../products/types/storeLocationTypes';
import { useRecipeContext } from '../RecipeContext';
import RecipeInstructionsMarkdown from '../components/RecipeInstructionsMarkdown';
import RecipeIngredientsPane from '../components/RecipeIngredientsPane';
import RecipePricingPane from '../components/RecipePricingPane';
import type { RecipePricing } from '../types';

export default function RecipeDetailsPage() {
  const { recipeId } = useParams<{ recipeId: string }>();
  const { recipes, isLoading, error, refreshRecipes } = useRecipeContext();
  const [pricing, setPricing] = useState<RecipePricing | null>(null);
  const [pricingStore, setPricingStore] = useState<StoreLocation | null>(null);
  const [pricingRefreshKey, setPricingRefreshKey] = useState(0);

  const handlePricingChange = useCallback((next: RecipePricing | null) => {
    setPricing(next);
  }, []);
  const handleStoreChange = useCallback((store: StoreLocation | null) => {
    setPricingStore(store);
  }, []);
  const handleLinesChanged = useCallback(() => {
    setPricingRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    setPricing(null);
    setPricingStore(null);
  }, [recipeId]);

  const recipe = recipes.find((item) => item.recipeId === recipeId);

  return (
    <main className="detail-enter w-full min-w-0 space-y-6 py-6">
      <Link
        to="/recipes"
        className="inline-block rounded text-sm font-medium text-ink underline decoration-border underline-offset-4 hover:decoration-ink"
      >
        ← Back to recipes
      </Link>

      {isLoading ? (
        <p role="status">Loading recipe...</p>
      ) : error ? (
        <div className="space-y-3">
          <p role="alert" className="text-red-700">
            {error}
          </p>
          <Button onClick={() => void refreshRecipes()}>Try again</Button>
        </div>
      ) : !recipe ? (
        <div>
          <h1 className="text-3xl font-semibold">Recipe not found</h1>
          <p className="text-muted">
            This recipe may have been removed or is unavailable.
          </p>
        </div>
      ) : (
        <>
          <header className="space-y-2">
            <h1 className="text-3xl font-semibold text-text">{recipe.name}</h1>
            <p className="text-sm text-muted">
              {recipe.description ?? 'No description provided'}
            </p>
            <p className="text-sm text-muted">
              Makes {recipe.servings}{' '}
              {recipe.servings === 1 ? 'serving' : 'servings'}
            </p>
          </header>

          <div className="grid items-start gap-6 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)] min-[900px]:gap-8">
            <div className="order-2 min-w-0 min-[900px]:order-1">
              <RecipeIngredientsPane
                key={recipe.recipeId}
                recipe={recipe}
                pricing={pricing}
                pricingStore={pricingStore}
                onLinesChanged={handleLinesChanged}
              />
            </div>
            <aside className="order-1 min-w-0 min-[900px]:sticky min-[900px]:top-24 min-[900px]:order-2">
              <RecipePricingPane
                key={`pricing-${recipe.recipeId}`}
                recipe={recipe}
                refreshKey={pricingRefreshKey}
                pricing={pricing}
                onPricingChange={handlePricingChange}
                onStoreChange={handleStoreChange}
              />
            </aside>
          </div>

          <section
            aria-labelledby="recipe-instructions-heading"
            className="space-y-3 rounded-xl border border-border bg-surface p-6"
          >
            <h2
              id="recipe-instructions-heading"
              className="text-xl font-semibold text-text"
            >
              Instructions
            </h2>
            {recipe.instructions.trim() ? (
              <RecipeInstructionsMarkdown>
                {recipe.instructions}
              </RecipeInstructionsMarkdown>
            ) : (
              <p className="text-sm leading-6 text-muted">
                No instructions added yet.
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
