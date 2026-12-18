import { useEffect, useId, useRef, useState } from 'react';
import Button from '../../../components/Button';
import Drawer from '../../../components/Drawer';
import { formatUnitPrice } from '../../../lib/format';
import { getIngredientDensity } from '../../ingredients/api';
import { formatQuantity } from '../../ingredients/utils/formatters';
import type { IngredientDensity } from '../../ingredients/types/densityTypes';
import { useProductContext } from '../ProductContext';
import {
  createProductPrice,
  listProductPrices,
} from '../api/product_price_api';
import { listStoreLocations } from '../api/store_locations_api';
import type { Product } from '../types/productTypes';
import type {
  CreateProductPriceInput,
  ProductPrice,
} from '../types/productPriceTypes';
import type { StoreLocation } from '../types/storeLocationTypes';
import { formatProductLabel } from '../utils/productLabel';
import { getPackageUnitPrice } from '../utils/unitPricing';
import ProductPriceForm from './ProductPriceForm';
import ProductPriceList from './ProductPriceList';

interface ProductPricesPaneProps {
  product: Product;
  onPriceSaved: () => void;
  openPriceOnMount?: boolean;
  onInitialPriceOpen?: () => void;
  initialStoreLocationId?: string;
}

export default function ProductPricesPane({
  product,
  onPriceSaved,
  openPriceOnMount = false,
  onInitialPriceOpen,
  initialStoreLocationId,
}: ProductPricesPaneProps) {
  const headingId = useId();
  const { units } = useProductContext();
  const unit = units.find((item) => item.unitId === product.packageUnitId);
  const productLabel = formatProductLabel(product);

  const [prices, setPrices] = useState<ProductPrice[]>([]);
  const [stores, setStores] = useState<StoreLocation[]>([]);
  const [density, setDensity] = useState<IngredientDensity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [newPriceId, setNewPriceId] = useState<string | null>(null);
  const [isPriceDrawerOpen, setIsPriceDrawerOpen] = useState(false);
  const hasAutoOpenedPrice = useRef(false);

  useEffect(() => {
    if (!successMessage) return;
    const timeoutId = window.setTimeout(() => setSuccessMessage(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  useEffect(() => {
    if (!newPriceId) return;
    const timeoutId = window.setTimeout(() => setNewPriceId(null), 2400);
    return () => window.clearTimeout(timeoutId);
  }, [newPriceId]);

  useEffect(() => {
    let ignore = false;

    async function loadData(): Promise<void> {
      try {
        const [loadedPrices, loadedStores] = await Promise.all([
          listProductPrices(product.productId),
          listStoreLocations(),
        ]);
        if (ignore) return;
        setPrices(loadedPrices);
        setStores(loadedStores);
        setLoadError(null);
      } catch (error) {
        if (ignore) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : 'Unable to load prices and stores.',
        );
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    void loadData();
    return () => {
      ignore = true;
    };
  }, [product.productId, loadAttempt]);

  useEffect(() => {
    let ignore = false;
    void getIngredientDensity(product.ingredientId)
      .then((saved) => {
        if (!ignore) setDensity(saved);
      })
      .catch(() => {
        if (!ignore) setDensity(null);
      });
    return () => {
      ignore = true;
    };
  }, [product.ingredientId]);

  useEffect(() => {
    if (
      !openPriceOnMount ||
      hasAutoOpenedPrice.current ||
      isLoading ||
      loadError !== null
    ) {
      return;
    }

    hasAutoOpenedPrice.current = true;
    setIsPriceDrawerOpen(true);
    onInitialPriceOpen?.();
  }, [isLoading, loadError, onInitialPriceOpen, openPriceOnMount]);

  function handleRetry(): void {
    setLoadError(null);
    setIsLoading(true);
    setLoadAttempt((current) => current + 1);
  }

  async function handleSubmit(input: CreateProductPriceInput): Promise<void> {
    setSuccessMessage(null);
    const saved = await createProductPrice({
      ...input,
      productId: product.productId,
    });
    setPrices((current) => [saved, ...current]);
    setIsPriceDrawerOpen(false);
    setNewPriceId(saved.priceId);
    onPriceSaved();
    const unitPrice = getPackageUnitPrice(
      saved,
      product,
      unit,
      density ? Number(density.densityGramsPerMl) : null,
    );
    setSuccessMessage(
      unitPrice
        ? `Price saved · ${formatUnitPrice(unitPrice)}.`
        : 'Price saved.',
    );
  }

  const densityGramsPerMl = density ? Number(density.densityGramsPerMl) : null;

  return (
    <section aria-labelledby={headingId} className="min-w-0 space-y-4 py-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={headingId} className="mb-0 mt-0 font-serif text-xl text-text">
            {productLabel}
          </h2>
          <p className="font-mono text-xs text-muted">
            Package · {formatQuantity(Number(product.packageQuantity))}{' '}
            {unit?.abbreviation ?? 'unknown unit'}
          </p>
        </div>

        <Button
          type="button"
          disabled={isLoading || loadError !== null || isPriceDrawerOpen}
          aria-haspopup="dialog"
          onClick={() => {
            setSuccessMessage(null);
            setIsPriceDrawerOpen(true);
          }}
          className="px-4 py-2"
        >
          Log a price
        </Button>
      </div>

      {isLoading ? (
        <p role="status" className="py-2 text-sm text-muted">
          Loading price history…
        </p>
      ) : loadError ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <p role="alert" className="text-sm text-red-700">
            {loadError}
          </p>
          <Button type="button" variant="secondary" onClick={handleRetry}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          {successMessage && (
            <p
              role="status"
              className="rounded-md bg-butter/30 px-3 py-2 font-mono text-xs text-text"
            >
              {successMessage}
            </p>
          )}

          <ProductPriceList
            prices={prices}
            stores={stores}
            product={product}
            unit={unit}
            densityGramsPerMl={densityGramsPerMl}
            newPriceId={newPriceId}
          />
        </>
      )}

      {isPriceDrawerOpen && (
        <Drawer
          title="Log a price"
          closeLabel="Close price form"
          onClose={() => setIsPriceDrawerOpen(false)}
        >
          <ProductPriceForm
            product={product}
            unit={unit}
            densityGramsPerMl={densityGramsPerMl}
            stores={stores}
            preferredStoreLocationId={initialStoreLocationId}
            title={`Price for ${productLabel}`}
            onSubmit={handleSubmit}
            onStoreCreated={(location) =>
              setStores((current) => [
                location,
                ...current.filter(
                  (store) => store.storeLocationId !== location.storeLocationId,
                ),
              ])
            }
            onCancel={() => setIsPriceDrawerOpen(false)}
          />
        </Drawer>
      )}
    </section>
  );
}
