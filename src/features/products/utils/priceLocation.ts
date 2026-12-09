import type { ProductPrice } from '../types/productPriceTypes';
import type { StoreLocation } from '../types/storeLocationTypes';

/** Groups prices by store, or by retailer for prices without a store. */
export function getPriceLocationKey(price: ProductPrice): string {
  return price.storeLocationId ?? `retailer:${price.retailerId}`;
}

/** A store-specific price, or a store-less price from the store's retailer. */
export function priceAppliesToStore(
  price: ProductPrice,
  store: Pick<StoreLocation, 'storeLocationId' | 'retailerId'>,
): boolean {
  return (
    price.storeLocationId === store.storeLocationId ||
    (price.storeLocationId === null && price.retailerId === store.retailerId)
  );
}

export function getPriceStore(
  price: ProductPrice,
  storesById: Map<string, StoreLocation>,
): StoreLocation | undefined {
  return price.storeLocationId
    ? storesById.get(price.storeLocationId)
    : undefined;
}

export function getPriceRetailerName(
  price: ProductPrice,
  storesById: Map<string, StoreLocation>,
): string {
  return (
    price.retailer?.name ??
    getPriceStore(price, storesById)?.retailer.name ??
    'Store'
  );
}

export function formatStoreLabel(store: StoreLocation): string {
  return `${store.city}${store.stateCode ? `, ${store.stateCode}` : ''} · ${store.addressLine1}`;
}
