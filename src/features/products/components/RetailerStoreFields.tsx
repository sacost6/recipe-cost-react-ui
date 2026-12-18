import { useEffect, useId, useState } from 'react';
import Button from '../../../components/Button';
import Drawer from '../../../components/Drawer';
import { listRetailers } from '../api/store_locations_api';
import type { Retailer, StoreLocation } from '../types/storeLocationTypes';
import { inputClassName } from '../utils/classNames';
import { formatStoreLabel } from '../../../lib/format';
import StoreLocationForm from './StoreLocationForm';

const NEW_STORE = '__new_store__';

export interface RetailerStoreValue {
  retailerId: string;
  /** Empty when the price isn't tied to a specific store. */
  storeLocationId: string;
}

interface RetailerStoreFieldsProps {
  value: RetailerStoreValue;
  onChange: (value: RetailerStoreValue) => void;
  stores: StoreLocation[];
  onStoreCreated: (store: StoreLocation) => void;
  disabled?: boolean;
  labelClassName?: string;
}

/**
 * A required retailer, then an optional store location for that retailer
 * (or a new one).
 */
export default function RetailerStoreFields({
  value,
  onChange,
  stores,
  onStoreCreated,
  disabled = false,
  labelClassName = 'mb-1 block text-sm font-medium text-text',
}: RetailerStoreFieldsProps) {
  const retailerSelectId = useId();
  const storeSelectId = useId();
  const [retailers, setRetailers] = useState<Retailer[]>([]);
  const [isLoadingRetailers, setIsLoadingRetailers] = useState(true);
  const [retailerError, setRetailerError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [showStoreForm, setShowStoreForm] = useState(false);

  useEffect(() => {
    let ignore = false;
    void listRetailers()
      .then((loaded) => {
        if (!ignore) setRetailers(loaded);
      })
      .catch((error: unknown) => {
        if (!ignore) {
          setRetailerError(
            error instanceof Error
              ? error.message
              : 'Unable to load retailers.',
          );
        }
      })
      .finally(() => {
        if (!ignore) setIsLoadingRetailers(false);
      });
    return () => {
      ignore = true;
    };
  }, [loadAttempt]);

  const retailerStores = stores.filter(
    (store) => store.retailerId === value.retailerId,
  );

  function handleRetailerChange(retailerId: string): void {
    const storeStillMatches = stores.some(
      (store) =>
        store.storeLocationId === value.storeLocationId &&
        store.retailerId === retailerId,
    );
    onChange({
      retailerId,
      storeLocationId: storeStillMatches ? value.storeLocationId : '',
    });
  }

  return (
    <>
      <div className="min-w-0">
        <label htmlFor={retailerSelectId} className={labelClassName}>
          Retailer
        </label>
        {retailerError ? (
          <div className="text-sm text-red-700">
            <p role="alert">{retailerError}</p>
            <Button
              type="button"
              variant="plain"
              className="underline"
              onClick={() => {
                setRetailerError(null);
                setIsLoadingRetailers(true);
                setLoadAttempt((current) => current + 1);
              }}
            >
              Retry retailers
            </Button>
          </div>
        ) : (
          <select
            id={retailerSelectId}
            aria-required="true"
            value={value.retailerId}
            disabled={disabled || isLoadingRetailers}
            onChange={(event) => handleRetailerChange(event.target.value)}
            className={`${inputClassName} ${value.retailerId ? '' : 'text-muted'}`}
          >
            <option value="">
              {isLoadingRetailers ? 'Loading retailers…' : 'Select a retailer'}
            </option>
            {retailers.map((retailer) => (
              <option key={retailer.retailerId} value={retailer.retailerId}>
                {retailer.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="min-w-0">
        <label htmlFor={storeSelectId} className={labelClassName}>
          Store location (optional)
        </label>
        <select
          id={storeSelectId}
          value={value.storeLocationId}
          disabled={disabled || !value.retailerId}
          onChange={(event) => {
            if (event.target.value === NEW_STORE) {
              setShowStoreForm(true);
              return;
            }
            onChange({ ...value, storeLocationId: event.target.value });
          }}
          className={`${inputClassName} ${value.storeLocationId ? '' : 'text-muted'}`}
        >
          <option value="">Any location</option>
          {retailerStores.map((store) => (
            <option key={store.storeLocationId} value={store.storeLocationId}>
              {formatStoreLabel(store, 'long')}
            </option>
          ))}
          <option value={NEW_STORE}>+ New store</option>
        </select>
      </div>

      {showStoreForm && (
        <Drawer
          title="Add store"
          closeLabel="Close store form"
          onClose={() => setShowStoreForm(false)}
        >
          {/* React bubbles submit events through portals; keep this form's
              submit from also submitting the enclosing price form. */}
          <div onSubmit={(event) => event.stopPropagation()}>
            <StoreLocationForm
              initialRetailerId={value.retailerId || undefined}
              onCreated={(store) => {
                onStoreCreated(store);
                onChange({
                  retailerId: store.retailerId,
                  storeLocationId: store.storeLocationId,
                });
                setShowStoreForm(false);
              }}
              onCancel={() => setShowStoreForm(false)}
            />
          </div>
        </Drawer>
      )}
    </>
  );
}
