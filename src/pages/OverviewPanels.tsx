import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import CountUp from '../components/CountUp';
import type { Ingredient } from '../features/ingredients/types';
import type { Recipe, RecipePricing } from '../features/recipes/types';
import { formatCurrency } from '../features/ingredients/utils/formatters';

export interface SetupStep {
  label: string;
  complete: boolean;
  detail: string;
  action: string;
  lockedNote?: string;
  to: string;
}

export interface RecipePricingSummary {
  recipe: Recipe;
  pricing: RecipePricing;
}

export interface LatestPriceRow {
  key: string;
  label: string;
  price: string;
  change: string;
  trend: 'up' | 'down' | 'same' | 'new';
  recordedAt: number;
}

export function SetupReceipt({
  steps,
  activeStepIndex,
  completedCount,
  costPerServing,
  totalMessage,
}: {
  steps: SetupStep[];
  activeStepIndex: number;
  completedCount: number;
  costPerServing: string;
  totalMessage?: string;
}) {
  return (
    <section
      aria-labelledby="setup-receipt-heading"
      className="receipt-paper receipt-offset-shadow relative w-full border-x border-t border-border bg-surface p-5 sm:p-8"
    >
      <header className="flex items-start justify-between gap-4">
        <div>
          <h2
            id="setup-receipt-heading"
            className="mb-0 mt-0 font-serif text-2xl font-medium tracking-[-0.02em] text-text sm:text-3xl"
          >
            Set up your first recipe
          </h2>
        </div>
        <p className="shrink-0 font-mono text-sm font-medium tabular-nums text-muted">
          <CountUp value={completedCount} /> of 4 done
        </p>
      </header>

      <div
        aria-label={`${completedCount} of 4 setup steps complete`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={completedCount}
        className="mt-5 h-1.5 overflow-hidden rounded-full bg-border"
      >
        <div
          className="h-full rounded-full bg-butter transition-[width] duration-500"
          style={{ width: `${(completedCount / 4) * 100}%` }}
        />
      </div>

      <ol className="mt-5 space-y-1">
        {steps.map((step, index) => {
          const isActive = index === activeStepIndex;
          const isLocked = !step.complete && !isActive;
          const style = {
            '--step-delay': `${index * 50}ms`,
          } as CSSProperties;
          const contents = (
            <>
              <span className="w-6 shrink-0 font-mono text-[11px] tabular-nums text-muted">
                {index + 1}
              </span>
              <StepMarker complete={step.complete} active={isActive} />
              <span className="min-w-0 shrink truncate text-sm sm:text-base">
                {step.label}
              </span>
              <span aria-hidden="true" className="receipt-leader" />
              {step.complete ? (
                <span className="max-w-[42%] shrink-0 truncate text-right font-mono text-xs tabular-nums text-muted sm:text-sm">
                  {step.detail}
                </span>
              ) : isActive ? (
                <span className="flex shrink-0 items-center gap-2">
                  {step.detail && (
                    <span className="hidden max-w-28 truncate text-right font-mono text-[10px] text-muted sm:inline sm:text-xs">
                      {step.detail}
                    </span>
                  )}
                  <span className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white sm:text-sm">
                    {step.action} <span aria-hidden="true">→</span>
                  </span>
                </span>
              ) : (
                <span className="shrink-0 font-mono text-[10px] text-muted sm:text-xs">
                  {step.lockedNote ?? 'locked'}
                </span>
              )}
            </>
          );

          return (
            <li key={step.label} className="dashboard-step-enter" style={style}>
              {isLocked ? (
                <div
                  aria-disabled="true"
                  className="flex min-h-14 items-center gap-2 rounded-lg px-2 py-3 opacity-50 sm:gap-3"
                >
                  {contents}
                </div>
              ) : (
                <Link
                  to={step.to}
                  aria-current={isActive ? 'step' : undefined}
                  className={`setup-step group flex min-h-14 items-center gap-2 rounded-lg px-2 py-3 transition-transform motion-safe:transition-transform motion-safe:hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-3 ${
                    isActive
                      ? 'bg-butter/30 text-text'
                      : 'text-muted hover:bg-background'
                  }`}
                  style={style}
                >
                  {contents}
                </Link>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-5 flex items-center gap-3 rounded-xl bg-ink px-4 py-4 text-white shadow-sm sm:px-5">
        <span className="shrink-0 text-sm font-medium sm:text-base">
          Cost per serving
        </span>
        <span
          aria-hidden="true"
          className="receipt-leader border-b-butter/50"
        />
        <span
          key={costPerServing}
          aria-label={`Cost per serving ${costPerServing}`}
          className={`shrink-0 rounded-md border-2 border-dashed border-butter/80 px-3 py-1 font-mono text-lg font-bold tabular-nums text-butter sm:text-xl ${
            costPerServing !== '$–.––' ? 'dashboard-total-land' : ''
          }`}
        >
          {costPerServing}
        </span>
      </div>

      {costPerServing === '$–.––' && totalMessage && (
        <p className="mt-3 text-xs text-muted">{totalMessage}</p>
      )}
    </section>
  );
}

export function StorePicker({
  stores,
  selectedStoreId,
  onChange,
}: {
  stores: Array<{ storeLocationId: string; label: string }>;
  selectedStoreId: string;
  onChange: (storeLocationId: string) => void;
}) {
  if (stores.length === 0) return null;

  return (
    <div className="receipt-offset-shadow rounded-xl border border-border bg-surface p-4">
      <label
        htmlFor="overview-store-picker"
        className="mb-1.5 block text-sm font-medium text-text"
      >
        Prices at
      </label>
      <select
        id="overview-store-picker"
        value={selectedStoreId}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-input-border bg-background px-3 py-2.5 text-sm text-text"
      >
        {stores.map((store) => (
          <option key={store.storeLocationId} value={store.storeLocationId}>
            {store.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function StepMarker({
  complete,
  active,
}: {
  complete: boolean;
  active: boolean;
}) {
  if (complete) {
    return (
      <span
        aria-hidden="true"
        className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink text-white"
      >
        <svg viewBox="0 0 16 16" className="h-3 w-3 fill-none">
          <path
            d="m3.2 8.2 3 3 6.5-6.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="dashboard-check-path"
          />
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
        active ? 'border-primary bg-primary text-white' : 'border-muted/50'
      }`}
    >
      {active ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
    </span>
  );
}

export function YourKitchenLedger({
  ingredientCount,
  storeCount,
  priceCount,
  recipeCount,
}: {
  ingredientCount: number;
  storeCount: number;
  priceCount: number;
  recipeCount: number;
}) {
  const items = [
    { label: 'Ingredients', value: ingredientCount, to: '/ingredients' },
    { label: 'Stores', value: storeCount, to: '/stores' },
    { label: 'Prices', value: priceCount, to: '/ingredients' },
    { label: 'Recipes', value: recipeCount, to: '/recipes' },
  ];

  return (
    <section
      aria-labelledby="your-kitchen-heading"
      className="receipt-paper receipt-offset-shadow relative border-x border-t border-border bg-surface p-5 sm:p-6"
    >
      <h2
        id="your-kitchen-heading"
        className="mb-3 mt-0 font-serif text-xl font-medium tracking-[-0.02em] text-text"
      >
        Your kitchen
      </h2>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.label}>
            <Link
              to={item.to}
              className="receipt-row group flex min-h-10 items-baseline gap-2 rounded px-1 py-2 text-sm text-text transition-transform motion-safe:transition-transform motion-safe:hover:translate-x-1 hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="shrink-0">{item.label}</span>
              <span aria-hidden="true" className="receipt-leader" />
              <CountUp
                value={item.value}
                padded
                className="shrink-0 text-sm font-semibold text-text"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LatestPricesPanel({
  rows,
  storeLabel,
}: {
  rows: LatestPriceRow[];
  storeLabel: string | null;
}) {
  return (
    <section
      aria-labelledby="latest-prices-heading"
      className="receipt-paper receipt-offset-shadow relative border-x border-t border-border bg-surface p-5 sm:p-6"
    >
      <h2
        id="latest-prices-heading"
        className="mb-3 mt-0 font-serif text-xl font-medium tracking-[-0.02em] text-text"
      >
        Latest prices
      </h2>

      {rows.length > 0 ? (
        <ul className="space-y-1">
          {rows.slice(0, 3).map((row) => (
            <li key={row.key}>
              <div className="receipt-row flex min-h-10 items-baseline gap-2 py-2 text-xs sm:text-sm">
                <span className="min-w-0 truncate text-text">{row.label}</span>
                <span aria-hidden="true" className="receipt-leader" />
                <span className="shrink-0 font-mono tabular-nums text-text">
                  {row.price}
                </span>
                <span
                  className={`shrink-0 font-mono text-[10px] tabular-nums ${
                    row.trend === 'up'
                      ? 'text-primary'
                      : row.trend === 'down'
                        ? 'text-olive'
                        : 'text-muted'
                  }`}
                >
                  {row.change}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-lg border border-dashed border-border p-3">
          <div aria-hidden="true" className="space-y-2 opacity-40">
            {['Olive oil', 'Flour', 'Butter'].map((label) => (
              <div
                key={label}
                className="receipt-row flex items-baseline gap-2 text-xs"
              >
                <span className="shrink-0 text-text">
                  {label} · {storeLabel ?? 'store'}
                </span>
                <span className="receipt-leader" />
                <span className="shrink-0 font-mono text-text">$—</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">
            Your first price will show up here.
          </p>
        </div>
      )}
    </section>
  );
}

export function RecipesPanel({ recipes }: { recipes: Recipe[] }) {
  return (
    <section
      aria-labelledby="recipes-preview-heading"
      className="receipt-paper receipt-offset-shadow relative border-x border-t border-border bg-surface p-5 sm:p-6"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2
          id="recipes-preview-heading"
          className="mb-0 mt-0 font-serif text-xl font-medium tracking-[-0.02em] text-text"
        >
          Recipes
        </h2>
        <Link
          to="/recipes"
          className="text-xs font-semibold text-primary underline underline-offset-4"
        >
          All recipes
        </Link>
      </div>

      {recipes.length > 0 ? (
        <ul className="space-y-1">
          {[...recipes]
            .sort(
              (first, second) =>
                Date.parse(second.updatedAt) - Date.parse(first.updatedAt),
            )
            .slice(0, 3)
            .map((recipe) => (
              <li key={recipe.recipeId}>
                <Link
                  to={`/recipes/${recipe.recipeId}`}
                  className="receipt-row flex min-h-10 items-baseline gap-2 rounded px-1 py-2 text-sm text-text transition-transform motion-safe:transition-transform motion-safe:hover:translate-x-1 hover:bg-background"
                >
                  <span className="min-w-0 truncate">{recipe.name}</span>
                  <span aria-hidden="true" className="receipt-leader" />
                  <span className="shrink-0 font-mono text-xs text-muted">
                    {recipe.servings} servings
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      ) : (
        <Link
          to="/recipes"
          className="flex min-h-28 flex-col items-center justify-center rounded-lg border border-dashed border-border px-4 py-5 text-center transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span
            aria-hidden="true"
            className="mb-2 grid h-8 w-8 place-items-center rounded-full border border-dashed border-primary text-xl text-primary"
          >
            +
          </span>
          <span className="text-sm text-muted">
            Your first recipe will show up here.
          </span>
        </Link>
      )}
    </section>
  );
}

export function SetupCompleteNote({
  completedCount,
}: {
  completedCount: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 receipt-offset-shadow">
      <p className="font-medium text-text">Setup complete</p>
      <p className="font-mono text-xs tabular-nums text-muted">
        <CountUp value={completedCount} /> of 4 steps
      </p>
    </div>
  );
}

export function RecipeCostComparison({
  summaries,
  isLoading,
}: {
  summaries: RecipePricingSummary[];
  isLoading: boolean;
}) {
  const priced = summaries
    .filter(
      ({ pricing }) => pricing.isComplete && pricing.costPerServing !== null,
    )
    .sort(
      (first, second) =>
        Number(first.pricing.costPerServing) -
        Number(second.pricing.costPerServing),
    );

  return (
    <section
      aria-labelledby="recipe-cost-comparison-heading"
      className="receipt-paper receipt-offset-shadow relative border-x border-t border-border bg-surface p-5 sm:p-6"
    >
      <h2
        id="recipe-cost-comparison-heading"
        className="mb-3 mt-0 font-serif text-xl font-medium tracking-[-0.02em] text-text"
      >
        Cost per serving
      </h2>
      {isLoading ? (
        <p role="status" className="text-sm text-muted">
          Comparing recipe costs…
        </p>
      ) : priced.length > 0 ? (
        <div className="space-y-1">
          <RecipeCostRow label="Lowest" summary={priced[0]} />
          <RecipeCostRow label="Highest" summary={priced[priced.length - 1]} />
        </div>
      ) : (
        <p className="text-sm text-muted">
          Recipe costs will appear after all ingredient prices are ready.
        </p>
      )}
    </section>
  );
}

function RecipeCostRow({
  label,
  summary,
}: {
  label: string;
  summary: RecipePricingSummary;
}) {
  return (
    <Link
      to={`/recipes/${summary.recipe.recipeId}`}
      className="receipt-row flex min-h-10 items-baseline gap-2 rounded px-1 py-2 text-sm text-text transition-transform motion-safe:transition-transform motion-safe:hover:translate-x-1 hover:bg-background"
    >
      <span className="shrink-0 text-muted">{label}</span>
      <span className="min-w-0 truncate">{summary.recipe.name}</span>
      <span aria-hidden="true" className="receipt-leader" />
      <span className="shrink-0 font-mono font-semibold tabular-nums text-text">
        {formatCurrency(Number(summary.pricing.costPerServing))}
      </span>
    </Link>
  );
}

export function UnpricedIngredientsPanel({
  ingredients,
  storeLabel,
}: {
  ingredients: Ingredient[];
  storeLabel: string | null;
}) {
  return (
    <section
      aria-labelledby="unpriced-ingredients-heading"
      className="receipt-paper receipt-offset-shadow relative border-x border-t border-border bg-surface p-5 sm:p-6"
    >
      <h2
        id="unpriced-ingredients-heading"
        className="mb-3 mt-0 font-serif text-xl font-medium tracking-[-0.02em] text-text"
      >
        Ingredients to price
      </h2>
      {ingredients.length > 0 ? (
        <ul className="space-y-1">
          {ingredients.slice(0, 4).map((ingredient) => (
            <li key={ingredient.ingredientId}>
              <Link
                to={`/ingredients/${ingredient.ingredientId}`}
                className="receipt-row flex min-h-10 items-baseline gap-2 rounded px-1 py-2 text-sm text-text transition-transform motion-safe:transition-transform motion-safe:hover:translate-x-1 hover:bg-background"
              >
                <span className="min-w-0 truncate">{ingredient.name}</span>
                <span aria-hidden="true" className="receipt-leader" />
                <span className="shrink-0 text-xs text-muted">
                  {storeLabel ?? 'Add a store'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">
          Every ingredient has a price at {storeLabel ?? 'your selected store'}.
        </p>
      )}
    </section>
  );
}

export function LatestRecipeCostPanel({
  summary,
}: {
  summary: RecipePricingSummary;
}) {
  const costLines = summary.pricing.lines
    .filter((line) => line.cost !== null && Number(line.cost) > 0)
    .map((line) => ({ ...line, numericCost: Number(line.cost) }));
  const total = costLines.reduce((sum, line) => sum + line.numericCost, 0);
  const colors = ['bg-primary', 'bg-accent', 'bg-ink', 'bg-muted'];

  return (
    <section
      aria-labelledby="latest-recipe-cost-heading"
      className="receipt-paper receipt-offset-shadow relative border-x border-t border-border bg-surface p-5 sm:p-6"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-muted">Latest recipe</p>
          <h2
            id="latest-recipe-cost-heading"
            className="mb-0 mt-1 font-serif text-xl font-medium tracking-[-0.02em] text-text"
          >
            {summary.recipe.name}
          </h2>
        </div>
        <Link
          to={`/recipes/${summary.recipe.recipeId}`}
          className="text-xs font-semibold text-primary underline underline-offset-4"
        >
          Open
        </Link>
      </div>

      {total > 0 ? (
        <>
          <div
            role="img"
            aria-label={`Cost breakdown for ${summary.recipe.name}: ${costLines
              .map(
                (line) =>
                  `${line.ingredientName} ${formatCurrency(line.numericCost)}`,
              )
              .join(', ')}`}
            className="flex h-3 overflow-hidden rounded-full bg-border"
          >
            {costLines.map((line, index) => (
              <span
                key={line.recipeIngredientId}
                className={colors[index % colors.length]}
                style={{ width: `${(line.numericCost / total) * 100}%` }}
              />
            ))}
          </div>
          <ul className="mt-3 space-y-1">
            {costLines.map((line, index) => (
              <li
                key={line.recipeIngredientId}
                className="receipt-row flex items-baseline gap-2 text-xs"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${colors[index % colors.length]}`}
                />
                <span className="min-w-0 truncate text-text">
                  {line.ingredientName}
                </span>
                <span aria-hidden="true" className="receipt-leader" />
                <span className="shrink-0 font-mono tabular-nums text-text">
                  {formatCurrency(line.numericCost)}
                </span>
              </li>
            ))}
          </ul>
          <div className="receipt-row mt-3 flex items-baseline gap-2 border-t border-dashed border-border pt-3 text-xs font-semibold">
            <span>Cost per serving</span>
            <span aria-hidden="true" className="receipt-leader" />
            <span className="shrink-0 font-mono tabular-nums text-primary">
              {formatCurrency(Number(summary.pricing.costPerServing))}
            </span>
          </div>
        </>
      ) : (
        <p className="text-sm text-muted">
          Add ingredients to see what contributes to this recipe cost.
        </p>
      )}
    </section>
  );
}
