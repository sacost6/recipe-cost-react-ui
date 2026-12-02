import { useEffect, useId, useState } from 'react';
import type { SubmitEvent } from 'react';
import Button from '../../../components/Button';
import { formatQuantity } from '../../ingredients/utils/formatters';
import type { CreateProductPriceInput } from '../types/productPriceTypes';
import type { Product, Unit } from '../types/productTypes';
import type {
  CreateStoreLocationInput,
  Retailer,
  StoreLocation,
} from '../types/storeLocationTypes';
import { createStoreLocation, listRetailers } from '../api/store_locations_api';
import { formatUnitPrice, getPackageUnitPrice } from '../utils/unitPricing';
import { inputClassName } from '../utils/classNames';

const NEW_STORE = '__new_store__';

interface ProductPriceFormProps {
  product: Product;
  unit: Unit | undefined;
  densityGramsPerMl?: number | null;
  stores: StoreLocation[];
  title?: string;
  onSubmit: (input: CreateProductPriceInput) => Promise<void>;
  onStoreCreated: (store: StoreLocation) => void;
  onCancel?: () => void;
}

function getLocalDateValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getRecordedAt(dateValue: string): string {
  const selectedDate = new Date(`${dateValue}T12:00:00`);
  const now = new Date();
  selectedDate.setHours(
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds(),
  );
  return selectedDate.toISOString();
}

export default function ProductPriceForm({
  product,
  unit,
  densityGramsPerMl,
  stores,
  title = 'Add price',
  onSubmit,
  onStoreCreated,
  onCancel,
}: ProductPriceFormProps) {
  const headingId = useId();
  const storeSelectId = useId();
  const priceId = useId();
  const dateId = useId();
  const [price, setPrice] = useState('');
  const [currencyCode] = useState('USD');
  const [recordedDate, setRecordedDate] = useState(() =>
    getLocalDateValue(new Date()),
  );
  const [selectedStoreLocationId, setSelectedStoreLocationId] = useState(
    () => stores[0]?.storeLocationId ?? NEW_STORE,
  );
  const [retailers, setRetailers] = useState<Retailer[]>([]);
  const [retailerLoadAttempt, setRetailerLoadAttempt] = useState(0);
  const [isLoadingRetailers, setIsLoadingRetailers] = useState(
    () => stores.length === 0,
  );
  const [retailerError, setRetailerError] = useState<string | null>(null);
  const [retailerId, setRetailerId] = useState('');
  const [streetName, setStreetName] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [isCreatingStore, setIsCreatingStore] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isAddingStore = selectedStoreLocationId === NEW_STORE;
  const disabled = isSubmitting || isCreatingStore;
  const unitPrice = getPackageUnitPrice(
    price,
    product,
    unit,
    densityGramsPerMl,
  );
  const packageSize = `${formatQuantity(Number(product.packageQuantity))} ${unit?.abbreviation ?? 'unit'}`;

  useEffect(() => {
    if (!isAddingStore) return;

    let cancelled = false;
    void listRetailers()
      .then((loaded) => {
        if (!cancelled) {
          setRetailers(loaded);
          setRetailerId(
            loaded.find((retailer) => retailer.name.toLowerCase() === 'kroger')
              ?.retailerId ??
              loaded[0]?.retailerId ??
              '',
          );
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setRetailerError(
            error instanceof Error ? error.message : 'Unable to load stores.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingRetailers(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAddingStore, retailerLoadAttempt]);

  function retryRetailers(): void {
    setRetailerError(null);
    setIsLoadingRetailers(true);
    setRetailerLoadAttempt((current) => current + 1);
  }

  async function handleCreateStore(): Promise<void> {
    if (isCreatingStore) return;
    setFormError(null);
    const input: CreateStoreLocationInput = {
      retailerId,
      streetName: streetName.trim(),
      city: city.trim(),
      stateCode: stateCode.trim().toUpperCase(),
    };

    if (
      !input.retailerId ||
      !input.streetName ||
      !input.city ||
      !input.stateCode
    ) {
      setFormError('Complete the store, street, city, and state fields.');
      return;
    }

    setIsCreatingStore(true);
    try {
      const created = await createStoreLocation(input);
      onStoreCreated(created);
      setSelectedStoreLocationId(created.storeLocationId);
      setStreetName('');
      setCity('');
      setStateCode('');
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to add this store.',
      );
    } finally {
      setIsCreatingStore(false);
    }
  }

  async function handleSubmit(
    event: SubmitEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (disabled) return;
    setFormError(null);

    const selectedStore = stores.find(
      (store) => store.storeLocationId === selectedStoreLocationId,
    );
    if (!selectedStore) {
      setFormError('Choose a store before saving this price.');
      return;
    }

    const trimmedPrice = price.trim();
    if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(trimmedPrice)) {
      setFormError('Enter a price with up to two decimal places.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        productId: product.productId,
        storeLocationId: selectedStore.storeLocationId,
        price: trimmedPrice,
        currencyCode,
        recordedAt: getRecordedAt(recordedDate),
      });
      setPrice('');
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to record the price.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      aria-labelledby={headingId}
      className="space-y-4 border-t border-border pt-4"
    >
      <h3 id={headingId} className="font-serif text-xl text-text">
        {title}
      </h3>

      <fieldset disabled={disabled} className="grid gap-3 sm:grid-cols-2">
        <label className="block sm:col-span-2" htmlFor={storeSelectId}>
          <span className="mb-1 block text-sm font-medium text-text">
            Store
          </span>
          <select
            id={storeSelectId}
            required
            value={selectedStoreLocationId}
            onChange={(event) => {
              const nextStoreId = event.target.value;
              setSelectedStoreLocationId(nextStoreId);
              if (nextStoreId === NEW_STORE && retailers.length === 0) {
                setIsLoadingRetailers(true);
                setRetailerError(null);
              }
            }}
            className={`${inputClassName} ${isAddingStore ? 'text-muted' : ''}`}
          >
            {stores.length === 0 && (
              <option value={NEW_STORE}>+ New store</option>
            )}
            {stores.map((store) => (
              <option key={store.storeLocationId} value={store.storeLocationId}>
                {store.retailer.name} · {store.city}
                {store.stateCode ? `, ${store.stateCode}` : ''}
              </option>
            ))}
            {stores.length > 0 && (
              <option value={NEW_STORE}>+ New store</option>
            )}
          </select>
        </label>

        {isAddingStore && (
          <div className="grid gap-3 border-l-2 border-butter pl-4 sm:col-span-2 sm:grid-cols-2">
            <p className="text-sm font-medium text-text sm:col-span-2">
              Add a store here to keep recording this price.
            </p>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-sm text-text">Retailer</span>
              <select
                required
                value={retailerId}
                disabled={isLoadingRetailers || retailers.length === 0}
                onChange={(event) => setRetailerId(event.target.value)}
                className={`${inputClassName} ${!retailerId ? 'text-muted' : ''}`}
              >
                <option value="">
                  {isLoadingRetailers
                    ? 'Loading retailers…'
                    : 'Select a retailer'}
                </option>
                {retailers.map((retailer) => (
                  <option key={retailer.retailerId} value={retailer.retailerId}>
                    {retailer.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-sm text-text">
                Street address
              </span>
              <input
                required
                autoComplete="street-address"
                value={streetName}
                placeholder="e.g. 123 Main Street"
                onChange={(event) => setStreetName(event.target.value)}
                className={inputClassName}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-text">City</span>
              <input
                required
                autoComplete="address-level2"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className={inputClassName}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-text">State</span>
              <input
                required
                autoComplete="address-level1"
                maxLength={2}
                value={stateCode}
                placeholder="e.g. IL"
                onChange={(event) => setStateCode(event.target.value)}
                className={inputClassName}
              />
            </label>
            {retailerError && (
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <p role="alert" className="text-sm text-red-700">
                  {retailerError}
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  className="px-3 py-1.5 text-xs"
                  onClick={retryRetailers}
                >
                  Retry
                </Button>
              </div>
            )}
            {!isLoadingRetailers &&
              retailers.length === 0 &&
              !retailerError && (
                <p className="text-sm text-muted sm:col-span-2">
                  No retailers are available to add yet.
                </p>
              )}
            <div className="sm:col-span-2">
              <Button
                type="button"
                variant="secondary"
                disabled={
                  isLoadingRetailers || retailers.length === 0 || disabled
                }
                onClick={() => void handleCreateStore()}
              >
                {isCreatingStore ? 'Adding store…' : 'Save store'}
              </Button>
            </div>
          </div>
        )}

        <label className="block" htmlFor={priceId}>
          <span className="mb-1 block text-sm font-medium text-text">
            Price
          </span>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-muted"
            >
              $
            </span>
            <input
              id={priceId}
              required
              inputMode="decimal"
              maxLength={13}
              placeholder="0.00"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className={`${inputClassName} pl-8 font-mono tabular-nums`}
            />
          </div>
        </label>
        <label className="block" htmlFor={dateId}>
          <span className="mb-1 block text-sm font-medium text-text">Date</span>
          <input
            id={dateId}
            required
            type="date"
            value={recordedDate}
            onChange={(event) => setRecordedDate(event.target.value)}
            className={inputClassName}
          />
        </label>

        <div className="flex items-end justify-between gap-3 border-t border-border pt-3 sm:col-span-2">
          <div>
            <p className="text-xs text-muted">Quantity · package size</p>
            <p className="font-mono text-sm tabular-nums text-text">
              {packageSize}
            </p>
          </div>
          {unitPrice && Number(price) > 0 && (
            <div
              aria-live="polite"
              className="rounded-lg border-2 border-dashed border-primary/50 bg-butter/20 px-4 py-2 text-right"
            >
              <p className="text-[10px] text-muted">Unit price</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-ink">
                {formatUnitPrice(unitPrice)}
              </p>
              <p className="text-xs text-muted">
                ${Number(price).toFixed(2)} for {packageSize} ={' '}
                {formatUnitPrice(unitPrice)}
              </p>
            </div>
          )}
        </div>
      </fieldset>

      {formError && (
        <p role="alert" className="text-sm text-red-700">
          {formError}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            disabled={disabled}
            onClick={onCancel}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={disabled || isAddingStore}>
          {isSubmitting ? 'Saving…' : 'Save price'}
        </Button>
      </div>
    </form>
  );
}
