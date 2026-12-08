import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Button from '../../../components/Button';
import { useProductContext } from '../../products/ProductContext';
import { useRecipeContext } from '../../recipes/RecipeContext';
import { listRecipeIngredients } from '../../recipes/api';
import type { RecipeIngredient } from '../../recipes/types';
import { getIngredientDensity } from '../api';
import { useIngredientContext } from '../IngredientsContext';
import IngredientDensityPane from '../components/IngredientDensityPane';
import IngredientProductsPane from '../components/IngredientProductsPane';
import type { IngredientProductsPaneHandle } from '../components/IngredientProductsPane';
import { useIngredientPriceOverview } from '../hooks/useIngredientPriceOverview';
import type { Ingredient } from '../types';
import type { IngredientDensity } from '../types/densityTypes';

export interface IngredientDetailsLocationState {
  openAddProduct?: boolean;
  openProductId?: string | null;
  openPriceForm?: boolean;
  storeLocationId?: string;
  openDensity?: boolean;
}

function formatShortDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function IngredientDetailsPage() {
  const { ingredientId } = useParams<{ ingredientId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const productsPaneRef = useRef<IngredientProductsPaneHandle>(null);
  const [initialActions] = useState<IngredientDetailsLocationState>(
    () => (location.state as IngredientDetailsLocationState | null) ?? {},
  );

  useEffect(() => {
    // Clear the flag so a reload or Back doesn't reopen the drawer.
    const state =
      (location.state as IngredientDetailsLocationState | null) ?? {};
    if (Object.values(state).some(Boolean)) {
      void navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);
  const { ingredients, isLoading, error, refreshIngredients } =
    useIngredientContext();
  const { products, units } = useProductContext();
  const {
    recipes,
    isLoading: isLoadingRecipes,
    error: recipesError,
  } = useRecipeContext();

  const ingredient = ingredients.find(
    (item) => item.ingredientId === ingredientId,
  );
  const selectedIngredients: Ingredient[] = ingredient ? [ingredient] : [];
  const priceOverview = useIngredientPriceOverview(
    selectedIngredients,
    products,
    units,
  );
  const ingredientProducts = products.filter(
    (product) => product.ingredientId === ingredientId,
  );

  const [densitySnapshot, setDensitySnapshot] = useState<{
    ingredientId: string;
    density: IngredientDensity | null;
  } | null>(null);
  const densityLoading = densitySnapshot?.ingredientId !== ingredientId;
  const density = densityLoading ? null : (densitySnapshot?.density ?? null);
  const [recipeUsageSnapshot, setRecipeUsageSnapshot] = useState<{
    key: string;
    recipeCount: number;
    volumeUseCount: number;
  } | null>(null);

  useEffect(() => {
    if (!ingredientId) return;
    let cancelled = false;
    void getIngredientDensity(ingredientId)
      .then((saved) => {
        if (!cancelled) setDensitySnapshot({ ingredientId, density: saved });
      })
      .catch(() => {
        if (!cancelled) setDensitySnapshot({ ingredientId, density: null });
      });
    return () => {
      cancelled = true;
    };
  }, [ingredientId]);

  const recipeIds = recipes.map((recipe) => recipe.recipeId).join(',');
  const recipeUsageKey = `${ingredientId}:${recipeIds}`;
  useEffect(() => {
    if (isLoadingRecipes || !ingredientId) return;
    let cancelled = false;

    if (recipes.length === 0) return;

    void Promise.all(
      recipes.map((recipe) => listRecipeIngredients(recipe.recipeId)),
    )
      .then((recipeIngredients) => {
        if (cancelled) return;
        const matching: RecipeIngredient[][] = recipeIngredients.map((items) =>
          items.filter((item) => item.ingredientId === ingredientId),
        );
        const uses = matching.flat();
        setRecipeUsageSnapshot({
          key: recipeUsageKey,
          recipeCount: matching.filter((items) => items.length > 0).length,
          volumeUseCount: uses.filter((item) => item.unit.unitType === 'volume')
            .length,
        });
      })
      .catch(() => {
        if (!cancelled) setRecipeUsageSnapshot(null);
      });

    return () => {
      cancelled = true;
    };
  }, [ingredientId, isLoadingRecipes, recipeIds, recipeUsageKey, recipes]);

  const bestPrice = ingredient
    ? priceOverview.bestPriceByIngredient.get(ingredient.ingredientId)
    : undefined;
  const priceCount = ingredient
    ? (priceOverview.priceCountByIngredient.get(ingredient.ingredientId) ?? 0)
    : 0;
  const latestPriceLabelByProduct = new Map<string, string>();
  for (const [productId, latest] of priceOverview.latestPriceByProduct) {
    latestPriceLabelByProduct.set(
      productId,
      latest.unitPriceDisplay
        ? `${latest.packagePrice} · ${latest.unitPriceDisplay}`
        : latest.packagePrice,
    );
  }

  const recipeUsage =
    !isLoadingRecipes && !recipesError && recipes.length === 0
      ? { recipeCount: 0, volumeUseCount: 0 }
      : recipeUsageSnapshot?.key === recipeUsageKey
        ? recipeUsageSnapshot
        : null;

  return (
    <main className="detail-enter w-full min-w-0 space-y-6 py-6">
      <Link
        to="/ingredients"
        className="inline-block rounded text-sm font-medium text-ink underline decoration-border underline-offset-4 hover:decoration-ink"
      >
        ← Back to ingredients
      </Link>

      {isLoading ? (
        <p role="status">Loading ingredient…</p>
      ) : error ? (
        <div className="space-y-3">
          <p role="alert" className="text-red-700">
            {error}
          </p>
          <Button onClick={() => void refreshIngredients()}>Try again</Button>
        </div>
      ) : !ingredient ? (
        <div>
          <h1 className="font-serif text-3xl text-text">
            Ingredient not found
          </h1>
          <p className="text-muted">
            This ingredient may have been removed or is unavailable.
          </p>
        </div>
      ) : (
        <>
          <header className="border-b border-border pb-4">
            <h1 className="mb-1 mt-0 font-serif text-4xl font-medium tracking-[-0.03em] text-text">
              {ingredient.name}
            </h1>
            <p className="font-mono text-xs tabular-nums text-muted sm:text-sm">
              {ingredientProducts.length}{' '}
              {ingredientProducts.length === 1 ? 'product' : 'products'} ·{' '}
              {priceOverview.isLoading
                ? 'loading prices'
                : priceOverview.error
                  ? 'prices unavailable'
                  : `${priceCount} ${priceCount === 1 ? 'price' : 'prices'}`}
              {' · density '}
              {densityLoading ? 'checking' : density ? 'confirmed' : 'not set'}
            </p>
            {ingredient.description && (
              <p className="mt-2 max-w-2xl text-sm text-muted">
                {ingredient.description}
              </p>
            )}
            {bestPrice && (
              <p className="mt-2 font-mono text-sm tabular-nums text-olive">
                Best · {bestPrice.display}
              </p>
            )}
          </header>

          {recipesError && (
            <p role="status" className="text-sm text-muted">
              Recipe usage is temporarily unavailable.
            </p>
          )}
          {priceOverview.error && (
            <p role="status" className="text-sm text-muted">
              Price summary is temporarily unavailable.
            </p>
          )}

          <div className="grid items-start gap-6 min-[900px]:grid-cols-[7fr_5fr] min-[900px]:gap-8">
            <div className="min-w-0 space-y-6">
              <IngredientProductsPane
                key={ingredient.ingredientId}
                ref={productsPaneRef}
                ingredient={ingredient}
                priceCountByProduct={priceOverview.priceCountByProduct}
                latestPriceLabelByProduct={latestPriceLabelByProduct}
                onPricesChanged={priceOverview.refresh}
                openCreateOnMount={initialActions.openAddProduct === true}
                initialExpandProductId={initialActions.openProductId ?? undefined}
                openPriceForm={initialActions.openPriceForm === true}
                initialStoreLocationId={initialActions.storeLocationId}
              />
              <IngredientDensityPane
                key={`density-${ingredient.ingredientId}`}
                ingredient={ingredient}
                onDensityChange={(nextDensity) =>
                  setDensitySnapshot({
                    ingredientId: ingredient.ingredientId,
                    density: nextDensity,
                  })
                }
                openOnMount={initialActions.openDensity === true}
              />
            </div>

            <aside className="min-w-0 min-[900px]:sticky min-[900px]:top-24">
              <section className="receipt-offset-shadow rounded-xl border border-border bg-surface p-5 sm:p-6">
                <h2 className="mb-4 mt-0 font-serif text-xl text-text">
                  Costing status
                </h2>
                {priceOverview.error ? (
                  <span className="inline-flex rounded-full bg-background px-3 py-1.5 text-sm font-medium text-muted">
                    Price summary unavailable
                  </span>
                ) : priceOverview.isLoading ? (
                  <p role="status" className="text-sm text-muted">
                    Loading prices…
                  </p>
                ) : bestPrice ? (
                  <div className="rounded-md border-2 border-dashed border-primary/50 bg-butter/20 p-4">
                    <p className="text-xs text-muted">Best unit price</p>
                    <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-ink">
                      {bestPrice.display}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        productsPaneRef.current?.expandProduct(
                          bestPrice.productId,
                        )
                      }
                      className="mt-2 block text-left text-sm text-text underline decoration-border underline-offset-4 hover:decoration-ink"
                    >
                      {bestPrice.productLabel}
                    </button>
                    <p className="mt-1 font-mono text-xs text-muted">
                      Updated {formatShortDate(bestPrice.recordedAt)}
                      {bestPrice.source === 'kroger' ? ' · Kroger sync' : ''}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <span className="inline-flex rounded-full bg-amber-100 px-3 py-1.5 text-sm font-medium text-amber-950">
                      No price
                    </span>
                    <p className="text-sm text-muted">
                      {ingredientProducts.length === 0
                        ? 'Add a product with its package size and price to cost this ingredient.'
                        : 'Record a purchase price for one of its products.'}
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      className="px-4 py-2 text-sm"
                      onClick={() => {
                        const firstProduct = ingredientProducts[0];
                        if (firstProduct) {
                          productsPaneRef.current?.expandProduct(
                            firstProduct.productId,
                          );
                        } else {
                          productsPaneRef.current?.openCreate();
                        }
                      }}
                    >
                      {ingredientProducts.length === 0
                        ? 'Add product'
                        : 'Add a price'}
                    </Button>
                  </div>
                )}

                <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Density</span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        density
                          ? 'bg-olive/10 text-olive'
                          : recipeUsage?.volumeUseCount
                            ? 'bg-amber-100 text-amber-950'
                            : 'bg-background text-muted'
                      }`}
                    >
                      {density
                        ? 'Confirmed'
                        : recipeUsage?.volumeUseCount
                          ? 'Needs density'
                          : 'Optional'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Used in</span>
                    <span className="font-mono tabular-nums text-text">
                      {recipeUsage === null
                        ? '—'
                        : `${recipeUsage.recipeCount} ${recipeUsage.recipeCount === 1 ? 'recipe' : 'recipes'}`}
                    </span>
                  </div>
                </div>

                {!density && recipeUsage?.volumeUseCount ? (
                  <p className="mt-4 text-xs text-muted">
                    Confirm a volume conversion to cost cup and spoon amounts.
                  </p>
                ) : null}
              </section>
            </aside>
          </div>
        </>
      )}
    </main>
  );
}
