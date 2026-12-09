import { useId } from 'react';
import type { ProductPrice } from '../types/productPriceTypes';
import type { Product, Unit } from '../types/productTypes';
import type { StoreLocation } from '../types/storeLocationTypes';
import {
  getPriceLocationKey,
  getPriceRetailerName,
  getPriceStore,
} from '../utils/priceLocation';
import ProductPriceRow from './ProductPriceRow';

interface ProductPriceListProps {
  prices: ProductPrice[];
  stores: StoreLocation[];
  product: Product;
  unit: Unit | undefined;
  densityGramsPerMl: number | null;
  newPriceId: string | null;
}

export default function ProductPriceList({
  prices,
  stores,
  product,
  unit,
  densityGramsPerMl,
  newPriceId,
}: ProductPriceListProps) {
  const headingId = useId();
  const sortedPrices = [...prices].sort(
    (first, second) =>
      Date.parse(second.recordedAt) - Date.parse(first.recordedAt),
  );
  const storesById = new Map(
    stores.map((store) => [store.storeLocationId, store]),
  );
  const sparklineKey = sortedPrices[0]
    ? getPriceLocationKey(sortedPrices[0])
    : undefined;
  const sparklinePrices = sparklineKey
    ? sortedPrices
        .filter((price) => getPriceLocationKey(price) === sparklineKey)
        .slice(0, 10)
        .reverse()
    : [];
  const sparklineValues = sparklinePrices.map((price) => Number(price.price));
  const min = Math.min(...sparklineValues);
  const max = Math.max(...sparklineValues);
  const spread = max - min || 1;
  const sparklinePoints = sparklineValues
    .map((value, index) => {
      const x =
        sparklineValues.length < 2
          ? 60
          : (index / (sparklineValues.length - 1)) * 120;
      const y = 30 - ((value - min) / spread) * 24;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <h3 id={headingId} className="font-mono text-xs text-muted">
          Price history
        </h3>
        {sparklineValues.length >= 3 && (
          <svg
            aria-label="Recent package price trend"
            role="img"
            viewBox="0 0 120 36"
            className="h-9 w-28 text-primary"
          >
            <polyline
              points={sparklinePoints}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      {sortedPrices.length === 0 ? (
        <div className="rounded-md border border-dashed border-border px-3 py-3 text-sm text-muted">
          <span className="font-mono text-xs">— — — — —</span>
          <p className="mt-1">Your first price will show up here.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {sortedPrices.map((price, index) => {
            const previous = sortedPrices
              .slice(index + 1)
              .find(
                (candidate) =>
                  getPriceLocationKey(candidate) === getPriceLocationKey(price),
              );

            return (
              <ProductPriceRow
                key={price.priceId}
                price={price}
                store={getPriceStore(price, storesById)}
                retailerName={getPriceRetailerName(price, storesById)}
                product={product}
                unit={unit}
                densityGramsPerMl={densityGramsPerMl}
                previousPrice={previous}
                isLatest={index === 0}
                isNew={price.priceId === newPriceId}
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}
