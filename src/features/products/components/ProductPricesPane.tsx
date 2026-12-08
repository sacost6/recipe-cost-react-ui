import { useEffect, useId, useRef, useState } from 'react';
import Button from '../../../components/Button';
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
import { formatUnitPrice, getPackageUnitPrice } from '../utils/unitPricing';
import KrogerStoreMappingForm from './KrogerStoreMappingForm';
import ProductPriceForm from './ProductPriceForm';
import ProductPriceList from './ProductPriceList';

interface ProductPricesPaneProps {
  product: Product;
  onPriceSaved: () => void;
}

export default function ProductPricesPane({
  product,
  onPriceSaved,
}: ProductPricesPaneProps) {
  const headingId = useId();
  const formId = useId();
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
  const [activeForm, setActiveForm] = useState<'price' | 'map-store' | null>(
    null,
  );
  const [mappingStore, setMappingStore] = useState<StoreLocation | null>(null);
  const addPriceRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const previousForm = useRef(activeForm);

  useEffect(() => {
    if (activeForm) {
      formRef.current?.focus({ preventScroll: true });
      formRef.current?.scrollIntoView({ block: 'nearest' });
    } else if (previousForm.current) {
      addPriceRef.current?.focus({ preventScroll: true });
    }

    previousForm.current = activeForm;
  }, [activeForm]);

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
    setActiveForm(null);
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
          ref={addPriceRef}
          type="button"
          disabled={isLoading || loadError !== null || activeForm !== null}
          aria-expanded={activeForm === 'price'}
          aria-controls={formId}
          onClick={() => {
            setSuccessMessage(null);
            setActiveForm('price');
          }}
          className="px-4 py-2"
        >
          Add price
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

          {stores.length > 0 && (
            <section
              aria-label="Kroger price sync stores"
              className="rounded-md bg-surface/60 px-3 py-2"
            >
              <h3 className="mb-1 font-mono text-[11px] uppercase tracking-wide text-muted">
                Kroger price sync
              </h3>
              <ul className="space-y-1">
                {stores.map((store) => (
                  <li
                    key={store.storeLocationId}
                    className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-muted">
                      <span
                        aria-hidden="true"
                        className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                          store.krogerLocationId ? 'bg-olive' : 'bg-amber-500'
                        }`}
                      />
                      <span className="min-w-0 truncate">
                        {store.retailer.name} · {store.city}
                        {store.stateCode ? `, ${store.stateCode}` : ''}
                        {' · '}
                        {store.krogerLocationId ? 'mapped' : 'not mapped'}
                      </span>
                    </span>
                    <Button
                      type="button"
                      variant="plain"
                      className="rounded px-1 py-0.5 text-xs font-medium text-ink underline decoration-border underline-offset-4 hover:decoration-ink disabled:opacity-50"
                      disabled={activeForm !== null}
                      onClick={() => {
                        setMappingStore(store);
                        setActiveForm('map-store');
                      }}
                    >
                      {store.krogerLocationId ? 'Edit mapping' : 'Map store'}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div
            id={formId}
            ref={formRef}
            hidden={activeForm === null}
            tabIndex={-1}
            role="region"
            aria-label={
              activeForm === 'map-store'
                ? 'Map Kroger store'
                : `Add price for ${productLabel}`
            }
            className="scroll-mt-24 border-t border-border pt-4 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {activeForm === 'price' && (
              <ProductPriceForm
                product={product}
                unit={unit}
                densityGramsPerMl={densityGramsPerMl}
                stores={stores}
                title={`Add price for ${productLabel}`}
                onSubmit={handleSubmit}
                onStoreCreated={(location) =>
                  setStores((current) => [
                    location,
                    ...current.filter(
                      (store) =>
                        store.storeLocationId !== location.storeLocationId,
                    ),
                  ])
                }
                onCancel={() => setActiveForm(null)}
              />
            )}

            {activeForm === 'map-store' && mappingStore && (
              <KrogerStoreMappingForm
                store={mappingStore}
                onSaved={(updatedStore) => {
                  setStores((current) =>
                    current.map((store) =>
                      store.storeLocationId === updatedStore.storeLocationId
                        ? updatedStore
                        : store,
                    ),
                  );
                  setMappingStore(null);
                  setActiveForm(null);
                  setSuccessMessage('Store mapping saved.');
                }}
                onCancel={() => {
                  setMappingStore(null);
                  setActiveForm(null);
                }}
              />
            )}
          </div>
        </>
      )}
    </section>
  );
}
