import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../../components/Button';
import Drawer from '../../../components/Drawer';
import RowActionsMenu, {
  rowActionsMenuItemClassName,
} from '../../../components/RowActionsMenu';
import { useAuth } from '../../users/AuthContext';
import { listUserProductPrices } from '../api/product_price_api';
import {
  deleteStoreLocation,
  listStoreLocations,
} from '../api/store_locations_api';
import type { ProductPrice } from '../types/productPriceTypes';
import type { StoreLocation } from '../types/storeLocationTypes';
import { isKrogerFamilyRetailer } from '../utils/retailers';
import KrogerStoreMappingForm from '../components/KrogerStoreMappingForm';
import StoreLocationForm from '../components/StoreLocationForm';

type StoreAction =
  | { type: 'create' }
  | { type: 'edit'; store: StoreLocation }
  | { type: 'map'; store: StoreLocation }
  | null;

function shortAddress(store: StoreLocation): string {
  return [
    store.addressLine1,
    [store.city, store.stateCode].filter(Boolean).join(', '),
    store.postalCode,
  ]
    .filter(Boolean)
    .join(' · ');
}

export default function StoresPage() {
  const { user, setDefaultStoreLocation } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [stores, setStores] = useState<StoreLocation[]>([]);
  const [prices, setPrices] = useState<ProductPrice[]>([]);
  const [action, setAction] = useState<StoreAction>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingDefault, setIsSavingDefault] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (searchParams.get('new') !== '1') return;
    setAction({ type: 'create' });
    const next = new URLSearchParams(searchParams);
    next.delete('new');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    Promise.all([listStoreLocations(), listUserProductPrices()])
      .then(([loadedStores, loadedPrices]) => {
        if (cancelled) return;
        setStores(loadedStores);
        setPrices(loadedPrices);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load stores.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  const pricesByStore = useMemo(() => {
    const counts = new Map<string, number>();
    for (const price of prices) {
      if (!price.storeLocationId) continue;
      counts.set(
        price.storeLocationId,
        (counts.get(price.storeLocationId) ?? 0) + 1,
      );
    }
    return counts;
  }, [prices]);

  function closeAction() {
    setAction(null);
    if (searchParams.has('new')) {
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }

  async function chooseHomeStore(store: StoreLocation) {
    setIsSavingDefault(store.storeLocationId);
    setError(null);
    try {
      await setDefaultStoreLocation(store.storeLocationId);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Unable to set your home store.',
      );
    } finally {
      setIsSavingDefault(null);
    }
  }

  async function removeStore(store: StoreLocation) {
    const priceCount = pricesByStore.get(store.storeLocationId) ?? 0;
    if (priceCount > 0) {
      setError(
        `This store has ${priceCount} recorded ${priceCount === 1 ? 'price' : 'prices'} and cannot be deleted.`,
      );
      return;
    }
    if (!window.confirm(`Delete ${store.retailer.name} at ${shortAddress(store)}?`)) {
      return;
    }
    try {
      await deleteStoreLocation(store.storeLocationId);
      setStores((current) =>
        current.filter((item) => item.storeLocationId !== store.storeLocationId),
      );
      if (user?.defaultStoreLocationId === store.storeLocationId) {
        await setDefaultStoreLocation(null);
      }
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Unable to delete this store.',
      );
    }
  }

  function handleStoreSaved(savedStore: StoreLocation) {
    setStores((current) => {
      const found = current.some(
        (store) => store.storeLocationId === savedStore.storeLocationId,
      );
      return found
        ? current.map((store) =>
            store.storeLocationId === savedStore.storeLocationId
              ? savedStore
              : store,
          )
        : [savedStore, ...current];
    });
    setAction(null);
  }

  const drawerTitle =
    action?.type === 'edit'
      ? 'Edit store'
      : action?.type === 'map'
        ? 'Link to Kroger'
        : 'Add store';

  return (
    <main className="w-full min-w-0 space-y-6 py-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-text">Stores</h1>
          <p className="text-sm text-muted">
            Manage store locations and the prices recorded at each one.
          </p>
        </div>
        <Button type="button" onClick={() => setAction({ type: 'create' })}>
          Add store
        </Button>
      </header>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p role="alert">{error}</p>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="plain"
              className="font-medium underline"
              onClick={() => {
                setError(null);
                setIsLoading(true);
                setLoadAttempt((current) => current + 1);
              }}
            >
              Try again
            </Button>
            <Button
              type="button"
              variant="plain"
              className="font-medium underline"
              onClick={() => setError(null)}
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <p role="status" className="text-sm text-muted">
          Loading stores…
        </p>
      ) : stores.length === 0 ? (
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold">No stores yet</h2>
          <p className="mt-2 text-sm text-muted">
            Add a store to record prices and cost your recipes.
          </p>
        </section>
      ) : (
        <ul aria-label="Saved stores" className="grid gap-3 md:grid-cols-2">
          {stores.map((store) => {
            const priceCount = pricesByStore.get(store.storeLocationId) ?? 0;
            const isHome = user?.defaultStoreLocationId === store.storeLocationId;
            const isKrogerFamily = isKrogerFamilyRetailer(store.retailer.name);
            const isKrogerLinked =
              isKrogerFamily && Boolean(store.krogerLocationId);
            return (
              <li
                key={store.storeLocationId}
                className="group relative rounded-xl border border-border bg-surface p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-lg font-semibold text-text">
                        {store.retailer.name}
                      </h2>
                      {isHome && (
                        <span className="rounded-full bg-olive/10 px-2.5 py-1 text-xs font-medium text-olive">
                          Home store
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted">{shortAddress(store)}</p>
                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full ${isKrogerLinked ? 'bg-olive' : 'bg-amber-500'}`}
                        />
                        {isKrogerFamily
                          ? isKrogerLinked
                            ? 'Linked to Kroger'
                            : 'Not linked to Kroger'
                          : 'Kroger link unavailable'}
                      </span>
                      <span>
                        {priceCount} {priceCount === 1 ? 'price' : 'prices'} recorded
                      </span>
                    </div>
                  </div>
                  <RowActionsMenu label={`More actions for ${store.retailer.name}`}>
                    {(close) => (
                      <>
                        {!isHome && (
                          <button
                            type="button"
                            className={rowActionsMenuItemClassName}
                            disabled={isSavingDefault !== null}
                            onClick={() => {
                              close();
                              void chooseHomeStore(store);
                            }}
                          >
                            Set as home store
                          </button>
                        )}
                        <button
                          type="button"
                          className={rowActionsMenuItemClassName}
                          onClick={() => {
                            close();
                            setAction({ type: 'edit', store });
                          }}
                        >
                          Edit store
                        </button>
                        {isKrogerFamily && (
                          <button
                            type="button"
                            className={rowActionsMenuItemClassName}
                            onClick={() => {
                              close();
                              setAction({ type: 'map', store });
                            }}
                          >
                            {store.krogerLocationId ? 'Edit Kroger link' : 'Link to Kroger'}
                          </button>
                        )}
                        <button
                          type="button"
                          className={`${rowActionsMenuItemClassName} text-red-700`}
                          disabled={priceCount > 0}
                          title={
                            priceCount > 0
                              ? 'Stores with recorded prices cannot be deleted.'
                              : undefined
                          }
                          onClick={() => {
                            close();
                            void removeStore(store);
                          }}
                        >
                          Delete store
                        </button>
                      </>
                    )}
                  </RowActionsMenu>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {action && (
        <Drawer
          title={drawerTitle}
          closeLabel="Close store form"
          onClose={closeAction}
        >
          {(action.type === 'create' || action.type === 'edit') && (
            <StoreLocationForm
              key={action.type === 'edit' ? action.store.storeLocationId : 'new'}
              initialStore={action.type === 'edit' ? action.store : undefined}
              onCreated={handleStoreSaved}
              onCancel={closeAction}
            />
          )}
          {action.type === 'map' && (
            <KrogerStoreMappingForm
              store={action.store}
              onSaved={(updatedStore) => {
                setStores((current) =>
                  current.map((store) =>
                    store.storeLocationId === updatedStore.storeLocationId
                      ? updatedStore
                      : store,
                  ),
                );
                setAction(null);
              }}
              onCancel={closeAction}
            />
          )}
        </Drawer>
      )}
    </main>
  );
}
