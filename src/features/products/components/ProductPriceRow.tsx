import type { ProductPrice } from '../types/productPriceTypes';
import type { Product, Unit } from '../types/productTypes';
import type { StoreLocation } from '../types/storeLocationTypes';
import { formatMoney, formatUnitPrice } from '../../../lib/format';
import { getPackageUnitPrice } from '../utils/unitPricing';

interface ProductPriceRowProps {
  price: ProductPrice;
  store?: StoreLocation;
  retailerName: string;
  product: Product;
  unit: Unit | undefined;
  densityGramsPerMl: number | null;
  previousPrice?: ProductPrice;
  isLatest?: boolean;
  isNew?: boolean;
}

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

export default function ProductPriceRow({
  price,
  store,
  retailerName,
  product,
  unit,
  densityGramsPerMl,
  previousPrice,
  isLatest = false,
  isNew = false,
}: ProductPriceRowProps) {
  const difference = previousPrice
    ? Number(price.price) - Number(previousPrice.price)
    : 0;
  const unitPrice = getPackageUnitPrice(
    price,
    product,
    unit,
    densityGramsPerMl,
  );
  const date = new Date(price.recordedAt);
  const storeName = retailerName;
  const displayLocation = store
    ? [store.city, store.stateCode].filter(Boolean).join(', ')
    : price.storeLocationId
      ? ''
      : 'any location';

  return (
    <li
      className={`price-row flex flex-wrap items-baseline gap-x-2 gap-y-1 py-2 text-xs sm:text-sm ${
        isNew ? 'price-row-flash' : ''
      }`}
    >
      <span className="max-w-[40%] shrink-0 truncate text-text">
        {storeName}
        {displayLocation ? ` · ${displayLocation}` : ''}
      </span>
      <span aria-hidden="true" className="receipt-leader min-w-4" />
      <time
        dateTime={price.recordedAt}
        className="shrink-0 font-mono tabular-nums text-muted"
      >
        {dateFormatter.format(date)}
      </time>
      <span aria-hidden="true" className="receipt-leader min-w-4" />
      <span className="shrink-0 font-mono font-medium tabular-nums text-text">
        {formatMoney(price.price, price.currencyCode)}
      </span>
      {unitPrice && (
        <span className="ml-auto shrink-0 font-mono tabular-nums text-olive">
          {formatUnitPrice(unitPrice)}
        </span>
      )}
      {previousPrice && difference !== 0 && (
        <span
          aria-label={difference > 0 ? 'Price increased' : 'Price decreased'}
          className={`shrink-0 font-mono text-xs ${
            difference > 0 ? 'text-primary' : 'text-olive'
          }`}
        >
          {difference > 0 ? '↑' : '↓'}
        </span>
      )}
      {isLatest && <span className="sr-only">Latest recorded price</span>}
    </li>
  );
}
