import { useEffect, useMemo, useState } from 'react';
import Button from '../components/Button';
import { useAuth } from '../features/users/AuthContext';
import { useIngredientContext } from '../features/ingredients/IngredientsContext';
import { formatCurrency } from '../features/ingredients/utils/formatters';
import { useProductContext } from '../features/products/ProductContext';
import { listUserProductPrices } from '../features/products/api/product_price_api';
import type { ProductPrice } from '../features/products/types/productPriceTypes';
import { useRecipeContext } from '../features/recipes/RecipeContext';
import { getRecipePricing } from '../features/recipes/api';
import { listStoreLocations } from '../features/products/api/store_locations_api';
import type { StoreLocation } from '../features/products/types/storeLocationTypes';
import {
  LatestPricesPanel,
  LatestRecipeCostPanel,
  RecipeCostComparison,
  RecipesPanel,
  SetupCompleteNote,
  SetupReceipt,
  StorePicker,
  UnpricedIngredientsPanel,
  YourKitchenLedger,
} from './OverviewPanels';
import type {
  LatestPriceRow,
  RecipePricingSummary,
  SetupStep,
} from './OverviewPanels';

interface PricingSnapshot {
  key: string;
  summaries: RecipePricingSummary[];
  errors: string[];
}

function formatStoreLabel(store: StoreLocation): string {
  const address = [store.city, store.stateCode].filter(Boolean).join(', ');
  return [store.retailer.name, address].filter(Boolean).join(' · ');
}

function getLatestRecipe<T extends { recipeId: string; updatedAt: string }>(
  recipes: T[],
): T | null {
  return recipes.reduce<T | null>((latest, recipe) => {
    if (
      !latest ||
      Date.parse(recipe.updatedAt) > Date.parse(latest.updatedAt)
    ) {
      return recipe;
    }
    return latest;
  }, null);
}

function formatCost(value: string | null, currencyCode: string | null): string {
  if (value === null) return '—';

  const amount = Number(value);
  if (!Number.isFinite(amount)) return value;
  if (currencyCode === 'USD' || currencyCode === null) {
    return formatCurrency(amount);
  }

  return `${currencyCode} ${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function getDisplayName(email: string | undefined): string {
  const localPart = email?.split('@')[0]?.split('+')[0];
  if (!localPart) return 'there';

  return localPart
    .replace(/[._-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toLocaleUpperCase() + part.slice(1))
    .join(' ');
}

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getLatestPriceRows(
  prices: ProductPrice[],
  products: Array<{ productId: string; productName: string }>,
  stores: StoreLocation[],
  selectedStoreId: string,
): LatestPriceRow[] {
  const productById = new Map(
    products.map((product) => [product.productId, product]),
  );
  const storeById = new Map(
    stores.map((store) => [store.storeLocationId, store]),
  );
  const selectedPrices = selectedStoreId
    ? prices.filter((price) => price.storeLocationId === selectedStoreId)
    : prices;
  const byProductAndStore = new Map<string, ProductPrice[]>();

  for (const price of selectedPrices) {
    const key = `${price.productId}:${price.storeLocationId}`;
    const history = byProductAndStore.get(key) ?? [];
    history.push(price);
    byProductAndStore.set(key, history);
  }

  return [...byProductAndStore.entries()]
    .map(([key, history]) => {
      const sorted = history.sort(
        (first, second) =>
          Date.parse(second.recordedAt) - Date.parse(first.recordedAt),
      );
      const latest = sorted[0];
      const previous = sorted[1];
      const product = productById.get(latest.productId);
      const store = storeById.get(latest.storeLocationId);
      const currentAmount = Number(latest.price);
      const previousAmount = previous ? Number(previous.price) : null;
      let trend: LatestPriceRow['trend'] = 'new';
      let change = 'new';

      if (previousAmount !== null && Number.isFinite(currentAmount)) {
        const difference = currentAmount - previousAmount;
        trend = difference > 0 ? 'up' : difference < 0 ? 'down' : 'same';
        change =
          difference === 0
            ? 'same'
            : `${difference > 0 ? '↑' : '↓'} ${formatCost(
                Math.abs(difference).toFixed(2),
                latest.currencyCode,
              )}`;
      }

      const storeName = store?.retailer.name ?? 'Store';
      const location = store
        ? [store.city, store.stateCode].filter(Boolean).join(', ')
        : '';

      return {
        key,
        label: `${product?.productName ?? 'Product'} · ${storeName}${location ? ` · ${location}` : ''}`,
        price: formatCost(latest.price, latest.currencyCode),
        change,
        trend,
        recordedAt: Date.parse(latest.recordedAt),
      };
    })
    .sort((first, second) => second.recordedAt - first.recordedAt)
    .slice(0, 3);
}

export default function OverviewPage() {
  const { user } = useAuth();
  const {
    ingredients,
    isLoading: isLoadingIngredients,
    error: ingredientsError,
    refreshIngredients,
  } = useIngredientContext();
  const {
    products,
    isLoading: isLoadingProducts,
    error: productsError,
    refreshProducts,
  } = useProductContext();
  const {
    recipes,
    isLoading: isLoadingRecipes,
    error: recipesError,
    refreshRecipes,
  } = useRecipeContext();

  const [storeLocations, setStoreLocations] = useState<StoreLocation[] | null>(
    null,
  );
  const [storeError, setStoreError] = useState<string | null>(null);
  const [storeLoadAttempt, setStoreLoadAttempt] = useState(0);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [productPrices, setProductPrices] = useState<ProductPrice[] | null>(
    null,
  );
  const [productPricesError, setProductPricesError] = useState<string | null>(
    null,
  );
  const [priceListAttempt, setPriceListAttempt] = useState(0);
  const [pricingAttempt, setPricingAttempt] = useState(0);
  const [pricingSnapshot, setPricingSnapshot] =
    useState<PricingSnapshot | null>(null);

  const latestRecipe = getLatestRecipe(recipes);
  const selectedStore =
    storeLocations?.find(
      (store) => store.storeLocationId === selectedStoreId,
    ) ??
    storeLocations?.[0] ??
    null;
  const storeLabels = useMemo(
    () =>
      (storeLocations ?? []).map((store) => ({
        storeLocationId: store.storeLocationId,
        label: formatStoreLabel(store),
      })),
    [storeLocations],
  );
  const recipeRequestKey =
    selectedStore && recipes.length > 0
      ? `${selectedStore.storeLocationId}:${recipes
          .map((recipe) => recipe.recipeId)
          .join(',')}:${pricingAttempt}`
      : null;

  useEffect(() => {
    let cancelled = false;

    void listStoreLocations()
      .then((locations) => {
        if (!cancelled) {
          setStoreLocations(locations);
          setSelectedStoreId((current) =>
            locations.some((location) => location.storeLocationId === current)
              ? current
              : (locations[0]?.storeLocationId ?? ''),
          );
          setStoreError(null);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStoreError(
            error instanceof Error
              ? error.message
              : 'Unable to load store locations.',
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [storeLoadAttempt]);

  useEffect(() => {
    let cancelled = false;

    void listUserProductPrices()
      .then((prices) => {
        if (!cancelled) {
          setProductPrices(prices);
          setProductPricesError(null);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setProductPricesError(
            error instanceof Error
              ? error.message
              : 'Unable to load recorded prices.',
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [priceListAttempt]);

  useEffect(() => {
    if (!recipeRequestKey || !selectedStore) return;

    let cancelled = false;
    const requestKey = recipeRequestKey;
    const storeId = selectedStore.storeLocationId;
    const currentRecipes = [...recipes];

    async function loadRecipePricing() {
      const summaries: RecipePricingSummary[] = [];
      const errors: string[] = [];

      for (let index = 0; index < currentRecipes.length; index += 4) {
        const batch = currentRecipes.slice(index, index + 4);
        const results = await Promise.allSettled(
          batch.map((recipe) => getRecipePricing(recipe.recipeId, storeId)),
        );

        results.forEach((result, batchIndex) => {
          const recipe = batch[batchIndex];
          if (result.status === 'fulfilled') {
            summaries.push({ recipe, pricing: result.value });
          } else {
            errors.push(
              result.reason instanceof Error
                ? result.reason.message
                : `Unable to calculate ${recipe.name}.`,
            );
          }
        });
      }

      if (!cancelled) {
        setPricingSnapshot({ key: requestKey, summaries, errors });
      }
    }

    void loadRecipePricing();
    return () => {
      cancelled = true;
    };
  }, [recipeRequestKey, recipes, selectedStore]);

  const currentPricing =
    pricingSnapshot?.key === recipeRequestKey ? pricingSnapshot : null;
  const pricingByRecipeId = new Map(
    (currentPricing?.summaries ?? []).map((summary) => [
      summary.recipe.recipeId,
      summary.pricing,
    ]),
  );
  const latestRecipePricing = latestRecipe
    ? (pricingByRecipeId.get(latestRecipe.recipeId) ?? null)
    : null;
  const pricedProductIds = new Set(
    (productPrices ?? [])
      .filter(
        (price) => price.storeLocationId === selectedStore?.storeLocationId,
      )
      .map((price) => price.productId),
  );
  const ingredientPriceStatus = ingredients.map((ingredient) => {
    const linkedProducts = products.filter(
      (product) => product.ingredientId === ingredient.ingredientId,
    );
    return {
      ingredient,
      priced: linkedProducts.some((product) =>
        pricedProductIds.has(product.productId),
      ),
    };
  });
  const pricedIngredientCount = ingredientPriceStatus.filter(
    (item) => item.priced,
  ).length;
  const unpricedIngredients = ingredientPriceStatus
    .filter((item) => !item.priced)
    .map((item) => item.ingredient);
  const allIngredientsPriced =
    ingredients.length > 0 && pricedIngredientCount === ingredients.length;
  const recipePriceIssue = latestRecipePricing?.lines.find(
    (line) => line.issue,
  );
  const priceTargetIngredientId =
    recipePriceIssue?.ingredientId ??
    unpricedIngredients[0]?.ingredientId ??
    ingredients[0]?.ingredientId;
  const priceStepComplete = latestRecipe
    ? latestRecipePricing?.isComplete === true
    : allIngredientsPriced;
  const priceStepTo = priceTargetIngredientId
    ? `/ingredients/${priceTargetIngredientId}`
    : '/ingredients';
  const recipeCount = recipes.length;
  const storeCount = storeLocations?.length ?? 0;
  const priceCount = productPrices?.length ?? 0;
  const completedCount =
    Number(ingredients.length > 0) +
    Number(storeCount > 0) +
    Number(priceStepComplete) +
    Number(recipeCount > 0);
  const activeStepIndex = [
    ingredients.length > 0,
    storeCount > 0,
    priceStepComplete,
    recipeCount > 0,
  ].findIndex((complete) => !complete);
  const allStepsComplete = completedCount === 4;
  const latestCost =
    latestRecipePricing?.isComplete &&
    latestRecipePricing.costPerServing !== null
      ? formatCost(
          latestRecipePricing.costPerServing,
          latestRecipePricing.currencyCode,
        )
      : '$–.––';
  const steps: SetupStep[] = [
    {
      label: 'Add an ingredient',
      complete: ingredients.length > 0,
      detail: ingredients[0]?.name ?? 'none yet',
      action: 'Add ingredient',
      to: '/ingredients',
    },
    {
      label: 'Add a store',
      complete: storeCount > 0,
      detail: selectedStore ? formatStoreLabel(selectedStore) : 'none yet',
      action: 'Add a store',
      lockedNote: 'needs an ingredient',
      to: '/stores',
    },
    {
      label: latestRecipe ? 'Complete recipe cost' : 'Record a price',
      complete: priceStepComplete,
      detail: latestRecipePricing
        ? `${latestRecipePricing.lines.filter((line) => line.cost !== null).length} of ${latestRecipePricing.lines.length} priced`
        : `${pricedIngredientCount} of ${ingredients.length} priced`,
      action: latestRecipe ? 'Complete cost' : 'Record a price',
      lockedNote: 'needs a store',
      to: priceStepTo,
    },
    {
      label: 'Add a recipe',
      complete: recipeCount > 0,
      detail: latestRecipe?.name ?? 'none yet',
      action: 'Add a recipe',
      lockedNote: 'needs a price',
      to: '/recipes',
    },
  ];

  const isLoadingRecipePricing =
    recipeRequestKey !== null && currentPricing === null;
  const isLoadingWorkspace =
    isLoadingIngredients ||
    isLoadingProducts ||
    isLoadingRecipes ||
    (storeLocations === null && storeError === null) ||
    (productPrices === null && productPricesError === null) ||
    isLoadingRecipePricing;
  const latestPriceRows = getLatestPriceRows(
    productPrices ?? [],
    products,
    storeLocations ?? [],
    selectedStore?.storeLocationId ?? '',
  );
  const latestRecordedPrice = [...(productPrices ?? [])].sort(
    (first, second) =>
      Date.parse(second.recordedAt) - Date.parse(first.recordedAt),
  )[0];
  const latestPriceProduct = latestRecordedPrice
    ? products.find(
        (product) => product.productId === latestRecordedPrice.productId,
      )
    : null;
  const latestPriceStore = latestRecordedPrice
    ? storeLocations?.find(
        (store) =>
          store.storeLocationId === latestRecordedPrice.storeLocationId,
      )
    : null;
  const today = new Date();
  const dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(today);
  const heading = `${getGreeting(today.getHours())}, ${getDisplayName(user?.email)}.`;

  function retryStoreLocations() {
    setStoreError(null);
    setStoreLocations(null);
    setStoreLoadAttempt((current) => current + 1);
  }

  function retryProductPrices() {
    setProductPricesError(null);
    setProductPrices(null);
    setPriceListAttempt((current) => current + 1);
  }

  return (
    <main className="w-full min-w-0 space-y-7 py-6 sm:py-8">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="mb-1 mt-0 font-serif text-4xl font-medium tracking-[-0.04em] text-text lining-nums sm:text-5xl">
            {heading}
          </h1>
          <p className="font-mono text-xs text-muted sm:text-sm">
            {dateLabel}
            <span aria-hidden="true" className="mx-2">
              ·
            </span>
            {latestRecordedPrice && latestPriceProduct
              ? `Last price: ${latestPriceProduct.productName} · ${formatCost(
                  latestRecordedPrice.price,
                  latestRecordedPrice.currencyCode,
                )}${latestPriceStore ? ` at ${latestPriceStore.retailer.name}` : ''}`
              : 'No prices recorded yet'}
          </p>
        </div>
        <Button to="/recipes" className="shrink-0 self-start sm:self-auto">
          <span aria-hidden="true" className="mr-1 text-lg leading-none">
            +
          </span>
          Add a recipe
        </Button>
      </header>

      {ingredientsError && (
        <ErrorNotice message={ingredientsError} onRetry={refreshIngredients} />
      )}
      {productsError && (
        <ErrorNotice message={productsError} onRetry={refreshProducts} />
      )}
      {recipesError && (
        <ErrorNotice message={recipesError} onRetry={refreshRecipes} />
      )}
      {storeError && (
        <ErrorNotice message={storeError} onRetry={retryStoreLocations} />
      )}
      {productPricesError && (
        <ErrorNotice
          message={productPricesError}
          onRetry={retryProductPrices}
        />
      )}

      {isLoadingWorkspace ? (
        <section
          aria-label="Loading your kitchen overview"
          className="rounded-xl border border-border bg-surface p-6 receipt-offset-shadow sm:p-8"
        >
          <p role="status" className="text-muted">
            Loading your kitchen…
          </p>
        </section>
      ) : (
        <div className="grid items-start gap-6 min-[900px]:grid-cols-[7fr_5fr] min-[900px]:gap-8">
          <div className="min-w-0 space-y-6">
            <StorePicker
              stores={storeLabels}
              selectedStoreId={selectedStore?.storeLocationId ?? ''}
              onChange={setSelectedStoreId}
            />

            {allStepsComplete ? (
              <SetupCompleteNote completedCount={completedCount} />
            ) : (
              <SetupReceipt
                steps={steps}
                activeStepIndex={activeStepIndex}
                completedCount={completedCount}
                costPerServing={latestCost}
                totalMessage={
                  latestRecipe
                    ? 'Finish the missing recipe prices or unit conversions to show its cost.'
                    : ingredients.length > 0
                      ? 'Record a price for every ingredient to unlock recipe costing.'
                      : 'Add an ingredient to start your cost estimate.'
                }
              />
            )}

            {allStepsComplete ? (
              <>
                <RecipeCostComparison
                  summaries={currentPricing?.summaries ?? []}
                  isLoading={isLoadingRecipePricing}
                />
                <UnpricedIngredientsPanel
                  ingredients={unpricedIngredients}
                  storeLabel={
                    selectedStore ? formatStoreLabel(selectedStore) : null
                  }
                />
              </>
            ) : null}

            {currentPricing?.errors.length ? (
              <ErrorNotice
                message={currentPricing.errors[0]}
                onRetry={() => setPricingAttempt((current) => current + 1)}
              />
            ) : null}
          </div>

          <aside className="min-w-0 space-y-6" aria-label="Kitchen details">
            <YourKitchenLedger
              ingredientCount={ingredients.length}
              storeCount={storeCount}
              priceCount={priceCount}
              recipeCount={recipeCount}
            />
            <LatestPricesPanel
              rows={latestPriceRows}
              storeLabel={
                selectedStore ? formatStoreLabel(selectedStore) : null
              }
            />
            {!allStepsComplete && unpricedIngredients.length > 0 ? (
              <UnpricedIngredientsPanel
                ingredients={unpricedIngredients}
                storeLabel={
                  selectedStore ? formatStoreLabel(selectedStore) : null
                }
              />
            ) : null}
            <RecipesPanel recipes={recipes} />
            {allStepsComplete && latestRecipe && latestRecipePricing ? (
              <LatestRecipeCostPanel
                summary={{ recipe: latestRecipe, pricing: latestRecipePricing }}
              />
            ) : null}
          </aside>
        </div>
      )}
    </main>
  );
}

function ErrorNotice({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void | Promise<void>;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
      <p role="alert" className="text-sm text-red-700">
        {message}
      </p>
      <Button type="button" variant="secondary" onClick={() => void onRetry()}>
        Retry
      </Button>
    </div>
  );
}
