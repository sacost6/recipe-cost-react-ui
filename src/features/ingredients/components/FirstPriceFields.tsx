import { useEffect, useId, useState } from 'react';
import Button from '../../../components/Button';
import { useAuth } from '../../users/AuthContext';
import { listStoreLocations } from '../../products/api/store_locations_api';
import RetailerStoreFields from '../../products/components/RetailerStoreFields';
import type { Unit } from '../../products/types/productTypes';
import type { StoreLocation } from '../../products/types/storeLocationTypes';
import { inputClassName } from '../../products/utils/classNames';

export interface FirstPriceDraft {
  productName: string;
  price: string;
  packageQuantity: string;
  packageUnitId: string;
  retailerId: string;
  /** Optional; empty when the price isn't tied to a specific store. */
  storeLocationId: string;
  recordedDate: string;
}

interface FirstPriceFieldsProps {
  value: FirstPriceDraft;
  onChange: (patch: Partial<FirstPriceDraft>) => void;
  units: Unit[];
  disabled: boolean;
  /** Used as the product name placeholder and default. */
  ingredientName: string;
  priceError: string | null;
}

/**
 * Product, store and price fields for recording an ingredient's first price
 * while the ingredient is created.
 */
export default function FirstPriceFields({
  value,
  onChange,
  units,
  disabled,
  ingredientName,
  priceError,
}: FirstPriceFieldsProps) {
  const { user } = useAuth();
  const headingId = useId();
  const productNameId = useId();
  const priceId = useId();
  const priceErrorId = useId();
  const dateId = useId();

  const [stores, setStores] = useState<StoreLocation[]>([]);
  const [isLoadingStores, setIsLoadingStores] = useState(true);
  const [storeError, setStoreError] = useState<string | null>(null);
  const [storeLoadAttempt, setStoreLoadAttempt] = useState(0);

  const defaultStoreLocationId = user?.defaultStoreLocationId;
  const { retailerId, storeLocationId } = value;

  useEffect(() => {
    let ignore = false;

    async function loadStores(): Promise<void> {
      try {
        const loaded = await listStoreLocations();
        if (ignore) return;
        setStores(loaded);
      } catch (error) {
        if (ignore) return;
        setStoreError(
          error instanceof Error ? error.message : 'Unable to load stores.',
        );
      } finally {
        if (!ignore) setIsLoadingStores(false);
      }
    }

    void loadStores();
    return () => {
      ignore = true;
    };
  }, [storeLoadAttempt]);

  // Preselect the user's default store and its retailer once stores load.
  useEffect(() => {
    if (retailerId || storeLocationId) return;
    const preferred = stores.find(
      (store) => store.storeLocationId === defaultStoreLocationId,
    );
    if (!preferred) return;
    onChange({
      retailerId: preferred.retailerId,
      storeLocationId: preferred.storeLocationId,
    });
  }, [defaultStoreLocationId, onChange, retailerId, storeLocationId, stores]);

  function retryStores(): void {
    setIsLoadingStores(true);
    setStoreError(null);
    setStoreLoadAttempt((current) => current + 1);
  }

  return (
    <section
      aria-labelledby={headingId}
      className="space-y-3 border-t border-border pt-4"
    >
      <div>
        <h3 id={headingId} className="font-semibold text-text">
          First price
        </h3>
        <p className="text-sm text-muted">
          What you paid for this ingredient, and where.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor={priceId}
            className="mb-1.5 block text-sm font-medium text-muted"
          >
            Price
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-muted"
            >
              $
            </span>
            <input
              id={priceId}
              aria-required="true"
              aria-invalid={priceError ? true : undefined}
              aria-describedby={priceError ? priceErrorId : undefined}
              inputMode="decimal"
              maxLength={13}
              placeholder="0.00"
              value={value.price}
              disabled={disabled}
              onChange={(event) => onChange({ price: event.target.value })}
              className={`${inputClassName} pl-8 font-mono tabular-nums ${priceError ? 'border-red-600' : ''}`}
            />
          </div>
          {priceError && (
            <p
              id={priceErrorId}
              role="alert"
              className="mt-1 text-sm text-red-700"
            >
              {priceError}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <span className="mb-1.5 block text-sm font-medium text-muted">
            Package size
          </span>
          <div className="grid grid-cols-[1fr_1fr] overflow-hidden rounded-lg border border-input-border bg-white focus-within:ring-2 focus-within:ring-primary">
            <input
              type="text"
              inputMode="decimal"
              maxLength={13}
              placeholder="e.g. 16"
              aria-label="Package quantity"
              aria-required="true"
              value={value.packageQuantity}
              disabled={disabled}
              onChange={(event) =>
                onChange({ packageQuantity: event.target.value })
              }
              className="min-w-0 border-0 bg-transparent px-3 py-2 text-text placeholder:text-muted focus:outline-none focus:ring-0"
            />
            <select
              aria-label="Package unit"
              aria-required="true"
              value={value.packageUnitId}
              disabled={disabled || units.length === 0}
              onChange={(event) =>
                onChange({ packageUnitId: event.target.value })
              }
              className={`min-w-0 border-0 border-l border-border bg-transparent px-3 py-2 focus:outline-none focus:ring-0 ${value.packageUnitId ? 'text-text' : 'text-muted'}`}
            >
              <option value="">Unit</option>
              {units.map((unit) => (
                <option key={unit.unitId} value={unit.unitId}>
                  {unit.abbreviation}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoadingStores ? (
          <p role="status" className="text-sm text-muted sm:col-span-2">
            Loading stores...
          </p>
        ) : storeError ? (
          <div className="text-sm text-red-700 sm:col-span-2">
            <p role="alert">{storeError}</p>
            <Button
              type="button"
              variant="plain"
              onClick={retryStores}
              className="underline"
            >
              Retry stores
            </Button>
          </div>
        ) : (
          <RetailerStoreFields
            value={{ retailerId, storeLocationId }}
            onChange={onChange}
            stores={stores}
            onStoreCreated={(store) =>
              setStores((current) => [...current, store])
            }
            disabled={disabled}
            labelClassName="mb-1.5 block text-sm font-medium text-muted"
          />
        )}

        <div className="min-w-0">
          <label
            htmlFor={productNameId}
            className="mb-1.5 block text-sm font-medium text-muted"
          >
            Product name (optional)
          </label>
          <input
            id={productNameId}
            type="text"
            maxLength={150}
            placeholder={ingredientName.trim() || 'e.g. 2% milk'}
            value={value.productName}
            disabled={disabled}
            onChange={(event) => onChange({ productName: event.target.value })}
            className={inputClassName}
          />
        </div>

        <div className="min-w-0">
          <label
            htmlFor={dateId}
            className="mb-1.5 block text-sm font-medium text-muted"
          >
            Date
          </label>
          <input
            id={dateId}
            type="date"
            value={value.recordedDate}
            disabled={disabled}
            onChange={(event) => onChange({ recordedDate: event.target.value })}
            className={inputClassName}
          />
        </div>
      </div>
    </section>
  );
}
