import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Button from '../../../components/Button';
import { useProductContext } from '../../products/ProductContext';
import { useRecipeContext } from '../../recipes/RecipeContext';
import { useIngredientContext } from '../IngredientsContext';
import IngredientDensityPane from '../components/IngredientDensityPane';
import type { IngredientDensityPaneHandle } from '../components/IngredientDensityPane';
import IngredientProductsPane from '../components/IngredientProductsPane';
import type { IngredientProductsPaneHandle } from '../components/IngredientProductsPane';
import { useIngredientConversionCheck } from '../hooks/useIngredientConversionCheck';
import { useIngredientDensity } from '../hooks/useIngredientDensity';
import { useIngredientPriceOverview } from '../hooks/useIngredientPriceOverview';
import type { Ingredient } from '../types';
import { densityStatusChip, getDensityStatus } from '../utils/densityStatus';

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
  const densityPaneRef = useRef<IngredientDensityPaneHandle>(null);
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
  const { products, units, isLoading: isLoadingProducts } = useProductContext();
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

  const {
    density,
    isLoading: densityLoading,
    error: densityError,
    setDensity,
  } = useIngredientDensity(ingredientId);
  // The check's answer depends on the density, the products and the recipe
  // lines, so ask again when any of them changes.
  const conversionCheck = useIngredientConversionCheck(ingredientId, {
    enabled: !densityLoading && !isLoadingProducts && !isLoadingRecipes,
    refreshKey: [
      density ? `${density.densityId}:${density.source}` : 'none',
      ingredientProducts
        .map((product) => `${product.productId}:${product.packageUnitId}`)
        .join(','),
      recipes.map((recipe) => `${recipe.recipeId}:${recipe.version}`).join(','),
    ].join('|'),
  });
  const recipeUses = conversionCheck.check?.uses ?? null;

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

  const recipeCount =
    recipeUses === null
      ? null
      : new Set(recipeUses.map((use) => use.recipeId)).size;
  const densityStatus = getDensityStatus({
    density,
    isLoading: densityLoading || conversionCheck.isLoading,
    uses: recipeUses,
  });
  const densityChip = densityStatusChip[densityStatus.status];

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
          <header className="flex flex-col gap-2 border-b border-border pb-6">
            <h1 className="m-0 font-serif text-4xl font-medium tracking-[-0.03em] text-text">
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
              {
                {
                  checking: 'checking',
                  confirmed: 'confirmed',
                  default: 'USDA default',
                  needed: 'needed',
                  optional: 'not set',
                  unknown: 'unknown',
                }[densityStatus.status]
              }
            </p>
            {ingredient.description && (
              <p className="max-w-2xl text-sm leading-relaxed text-muted">
                {ingredient.description}
              </p>
            )}
            {bestPrice && (
              <p className="font-mono text-sm tabular-nums text-olive">
                Best · {bestPrice.display}
              </p>
            )}
          </header>

          {(recipesError || conversionCheck.error) && (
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
                initialExpandProductId={
                  initialActions.openProductId ?? undefined
                }
                openPriceForm={initialActions.openPriceForm === true}
                initialStoreLocationId={initialActions.storeLocationId}
              />
              <IngredientDensityPane
                key={`density-${ingredient.ingredientId}`}
                ref={densityPaneRef}
                ingredient={ingredient}
                density={density}
                isLoading={densityLoading}
                loadError={densityError}
                status={densityStatus.status}
                reason={densityStatus.reason}
                scrollIntoViewOnMount={initialActions.openDensity === true}
                onDensityChange={setDensity}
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
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${densityChip.className}`}
                    >
                      {densityChip.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Used in</span>
                    <span className="font-mono tabular-nums text-text">
                      {recipeCount === null
                        ? '—'
                        : `${recipeCount} ${recipeCount === 1 ? 'recipe' : 'recipes'}`}
                    </span>
                  </div>
                </div>

                {densityStatus.status === 'needed' && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs text-muted">
                      {densityStatus.reason} Confirm a density to cost those
                      lines.
                    </p>
                    <button
                      type="button"
                      onClick={() => densityPaneRef.current?.open()}
                      className="rounded text-xs font-semibold text-primary underline underline-offset-4 hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      Set density
                    </button>
                  </div>
                )}
              </section>
            </aside>
          </div>
        </>
      )}
    </main>
  );
}
