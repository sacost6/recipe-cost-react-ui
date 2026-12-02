import { useEffect, useState } from 'react';
import { listStoreLocations } from '../../products/api/store_locations_api';
import { listUserProductPrices } from '../../products/api/product_price_api';
import type { ProductPrice } from '../../products/types/productPriceTypes';
import type { Product, Unit } from '../../products/types/productTypes';
import type { StoreLocation } from '../../products/types/storeLocationTypes';
import {
  formatUnitPrice,
  getPackageUnitPrice,
} from '../../products/utils/unitPricing';
import type { Ingredient } from '../types';

export interface IngredientPriceBest {
  display: string;
  amount: number;
  unitLabel: string;
  currencyCode: string;
  storeName: string;
}

interface PriceOverviewSnapshot {
  key: string;
  prices: ProductPrice[];
  stores: StoreLocation[];
  error: string | null;
}

export function useIngredientPriceOverview(
  ingredients: Ingredient[],
  products: Product[],
  units: Unit[],
) {
  const ingredientIds = ingredients
    .map((ingredient) => ingredient.ingredientId)
    .sort()
    .join(',');
  const productIds = products
    .map((product) => product.productId)
    .sort()
    .join(',');
  const unitSignature = units
    .map((unit) => `${unit.unitId}:${unit.conversionToBase}`)
    .sort()
    .join(',');
  const requestKey = `${ingredientIds}|${productIds}|${unitSignature}`;
  const [snapshot, setSnapshot] = useState<PriceOverviewSnapshot | null>(null);
  const [refreshAttempt, setRefreshAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void Promise.all([listUserProductPrices(), listStoreLocations()])
      .then(([prices, stores]) => {
        if (!cancelled) {
          setSnapshot({ key: requestKey, prices, stores, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setSnapshot({
            key: requestKey,
            prices: [],
            stores: [],
            error:
              error instanceof Error
                ? error.message
                : 'Unable to load ingredient prices.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, refreshAttempt]);

  const current = snapshot?.key === requestKey ? snapshot : null;
  const prices = current?.prices ?? [];
  const storesById = new Map(
    (current?.stores ?? []).map((store) => [store.storeLocationId, store]),
  );
  const productsById = new Map(
    products.map((product) => [product.productId, product]),
  );
  const unitsById = new Map(units.map((unit) => [unit.unitId, unit]));
  const priceCountByProduct = new Map<string, number>();

  for (const price of prices) {
    priceCountByProduct.set(
      price.productId,
      (priceCountByProduct.get(price.productId) ?? 0) + 1,
    );
  }

  const bestPriceByIngredient = new Map<string, IngredientPriceBest>();
  const priceCountByIngredient = new Map<string, number>();
  const pricedIngredientIds = new Set<string>();
  const latestByProductStore = new Map<string, ProductPrice[]>();

  for (const price of prices) {
    const key = `${price.productId}:${price.storeLocationId}`;
    const history = latestByProductStore.get(key) ?? [];
    history.push(price);
    latestByProductStore.set(key, history);
  }

  for (const history of latestByProductStore.values()) {
    history.sort(
      (first, second) =>
        Date.parse(second.recordedAt) - Date.parse(first.recordedAt),
    );
    const latestPrice = history[0];
    const product = productsById.get(latestPrice.productId);
    if (!product) continue;

    pricedIngredientIds.add(product.ingredientId);
    priceCountByIngredient.set(
      product.ingredientId,
      (priceCountByIngredient.get(product.ingredientId) ?? 0) + history.length,
    );
    const unit = unitsById.get(product.packageUnitId);
    const unitPrice = getPackageUnitPrice(latestPrice, product, unit);
    if (!unitPrice) continue;

    const store = storesById.get(latestPrice.storeLocationId);
    const storeName = store?.retailer.name ?? 'Store';
    const candidate: IngredientPriceBest = {
      display: `${formatUnitPrice(unitPrice)} · ${storeName}`,
      amount: unitPrice.amount,
      unitLabel: unitPrice.unitLabel,
      currencyCode: unitPrice.currencyCode,
      storeName,
    };
    const existing = bestPriceByIngredient.get(product.ingredientId);

    if (
      !existing ||
      (candidate.unitLabel === 'g' && existing.unitLabel !== 'g') ||
      (candidate.unitLabel === existing.unitLabel &&
        candidate.currencyCode === existing.currencyCode &&
        candidate.amount < existing.amount)
    ) {
      bestPriceByIngredient.set(product.ingredientId, candidate);
    }
  }

  return {
    isLoading: current === null,
    error: current?.error ?? null,
    priceCount: prices.length,
    priceCountByProduct,
    priceCountByIngredient,
    pricedIngredientCount: ingredients.filter((ingredient) =>
      pricedIngredientIds.has(ingredient.ingredientId),
    ).length,
    bestPriceByIngredient,
    refresh: () => setRefreshAttempt((current) => current + 1),
  };
}
