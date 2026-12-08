import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../users/AuthContext';
import { listStoreLocations } from '../../products/api/store_locations_api';
import type { StoreLocation } from '../../products/types/storeLocationTypes';
import { formatCurrency } from '../../ingredients/utils/formatters';
import { getRecipePricing } from '../api';
import type { Recipe, RecipePricing } from '../types';

interface RecipePricingPaneProps {
  recipe: Recipe;
  refreshKey: number;
  pricing: RecipePricing | null;
  onPricingChange: (pricing: RecipePricing | null) => void;
  onStoreChange: (store: StoreLocation | null) => void;
}

function storeLabel(store: StoreLocation): string {
  const address = [store.addressLine1, store.city, store.stateCode]
    .filter(Boolean)
    .join(', ');
  return `${store.retailer.name} · ${address}`;
}

function costLabel(amount: string | null, currency: string | null): string {
  if (amount === null) return '—';
  const value = Number(amount);
  if (!Number.isFinite(value)) return amount;
  return currency && currency !== 'USD'
    ? `${currency} ${value.toFixed(2)}`
    : formatCurrency(value);
}

export default function RecipePricingPane({
  recipe,
  refreshKey,
  pricing,
  onPricingChange,
  onStoreChange,
}: RecipePricingPaneProps) {
  const { user } = useAuth();
  const storeSelectId = useId();
  const [stores, setStores] = useState<StoreLocation[]>([]);
  const [storeLocationId, setStoreLocationId] = useState('');
  const [isLoadingStores, setIsLoadingStores] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pricingError, setPricingError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void listStoreLocations()
      .then((loadedStores) => {
        if (cancelled) return;
        setStores(loadedStores);
        setStoreLocationId((current) =>
          loadedStores.some((store) => store.storeLocationId === current)
            ? current
            : loadedStores.find(
                  (store) =>
                    store.storeLocationId === user?.defaultStoreLocationId,
                )?.storeLocationId ?? loadedStores[0]?.storeLocationId ?? '',
        );
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Unable to load store locations.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingStores(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.defaultStoreLocationId]);

  const selectedStore = stores.find(
    (store) => store.storeLocationId === storeLocationId,
  );

  useEffect(() => {
    onStoreChange(selectedStore ?? null);
  }, [onStoreChange, selectedStore]);

  useEffect(() => {
    if (!storeLocationId) {
      onPricingChange(null);
      return;
    }
    let cancelled = false;
    setIsCalculating(true);
    setPricingError(null);
    onPricingChange(null);
    void getRecipePricing(recipe.recipeId, storeLocationId)
      .then((nextPricing) => {
        if (!cancelled) onPricingChange(nextPricing);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        onPricingChange(null);
        setPricingError(
          error instanceof Error
            ? error.message
            : 'Unable to calculate recipe costs.',
        );
      })
      .finally(() => {
        if (!cancelled) setIsCalculating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [onPricingChange, recipe.recipeId, recipe.version, refreshKey, storeLocationId]);

  const partialPerServing = pricing
    ? (Number(pricing.knownSubtotal) / pricing.servings).toFixed(2)
    : null;

  return (
    <section className="space-y-4 rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          Cost per serving
        </p>
        {isCalculating ? (
          <p role="status" className="mt-2 text-sm text-muted">
            Updating recipe cost…
          </p>
        ) : pricing ? (
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-primary">
            {pricing.isComplete
              ? costLabel(pricing.costPerServing, pricing.currencyCode)
              : `At least ${costLabel(partialPerServing, pricing.currencyCode)}`}
          </p>
        ) : (
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-muted">
            —
          </p>
        )}
      </div>

      {isLoadingStores ? (
        <p role="status" className="text-sm text-muted">
          Loading store locations…
        </p>
      ) : loadError ? (
        <p role="alert" className="text-sm text-red-700">
          {loadError}
        </p>
      ) : stores.length === 0 ? (
        <p className="text-sm text-muted">
          <Link to="/stores?new=1" className="font-medium text-primary underline">
            Add a store
          </Link>{' '}
          and record prices to cost this recipe.
        </p>
      ) : (
        <label className="block" htmlFor={storeSelectId}>
          <span className="mb-1 block text-sm font-medium text-text">
            Pricing store
          </span>
          <select
            id={storeSelectId}
            value={storeLocationId}
            onChange={(event) => {
              setStoreLocationId(event.target.value);
              onPricingChange(null);
            }}
            className="w-full rounded-lg border border-input-border bg-white px-3 py-2.5 text-sm text-text"
          >
            {stores.map((store) => (
              <option key={store.storeLocationId} value={store.storeLocationId}>
                {storeLabel(store)}
              </option>
            ))}
          </select>
        </label>
      )}

      {pricingError && (
        <p role="alert" className="text-sm text-red-700">
          {pricingError}
        </p>
      )}

      {pricing && !isCalculating && (
        <dl className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
          <div>
            <dt className="text-muted">{pricing.isComplete ? 'Total' : 'Known total'}</dt>
            <dd className="mt-1 font-semibold text-text">
              {pricing.isComplete
                ? costLabel(pricing.totalCost, pricing.currencyCode)
                : `At least ${costLabel(pricing.knownSubtotal, pricing.currencyCode)}`}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Status</dt>
            <dd className="mt-1 font-semibold text-text">
              {pricing.isComplete
                ? 'Complete'
                : `${pricing.lines.filter((line) => line.cost !== null).length} of ${pricing.lines.length} priced`}
            </dd>
          </div>
        </dl>
      )}
      {pricing && !pricing.isComplete && !isCalculating && (
        <p role="status" className="text-xs text-muted">
          At least {costLabel(partialPerServing, pricing.currencyCode)} per serving ·{' '}
          {pricing.lines.filter((line) => line.cost === null).length} missing
        </p>
      )}
    </section>
  );
}
