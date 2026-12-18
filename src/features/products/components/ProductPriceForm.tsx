import { useId, useState } from 'react';
import type { SubmitEvent } from 'react';
import Button from '../../../components/Button';
import { formatMoney, formatUnitPrice } from '../../../lib/format';
import { useAuth } from '../../users/AuthContext';
import { formatQuantity } from '../../ingredients/utils/formatters';
import type { CreateProductPriceInput } from '../types/productPriceTypes';
import type { Product, Unit } from '../types/productTypes';
import type { StoreLocation } from '../types/storeLocationTypes';
import { getPackageUnitPrice } from '../utils/unitPricing';
import { inputClassName } from '../utils/classNames';
import {
  getLocalDateValue,
  getRecordedAt,
  PRICE_PATTERN,
} from '../utils/priceDates';
import RetailerStoreFields from './RetailerStoreFields';
import type { RetailerStoreValue } from './RetailerStoreFields';

interface ProductPriceFormProps {
  product: Product;
  unit: Unit | undefined;
  densityGramsPerMl?: number | null;
  stores: StoreLocation[];
  preferredStoreLocationId?: string;
  title?: string;
  onSubmit: (input: CreateProductPriceInput) => Promise<void>;
  onStoreCreated: (store: StoreLocation) => void;
  onCancel?: () => void;
}

export default function ProductPriceForm({
  product,
  unit,
  densityGramsPerMl,
  stores,
  preferredStoreLocationId,
  title = 'Add price',
  onSubmit,
  onStoreCreated,
  onCancel,
}: ProductPriceFormProps) {
  const { user } = useAuth();
  const headingId = useId();
  const priceId = useId();
  const dateId = useId();
  const [price, setPrice] = useState('');
  const [currencyCode] = useState('USD');
  const [recordedDate, setRecordedDate] = useState(() =>
    getLocalDateValue(new Date()),
  );
  // Start from the preferred (or default) store and its retailer, if any.
  const [location, setLocation] = useState<RetailerStoreValue>(() => {
    const store = stores.find(
      (candidate) =>
        candidate.storeLocationId ===
        (preferredStoreLocationId ?? user?.defaultStoreLocationId),
    );
    return {
      retailerId: store?.retailerId ?? '',
      storeLocationId: store?.storeLocationId ?? '',
    };
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const disabled = isSubmitting;
  const unitPrice = getPackageUnitPrice(
    price,
    product,
    unit,
    densityGramsPerMl,
  );
  const packageSize = `${formatQuantity(Number(product.packageQuantity))} ${unit?.abbreviation ?? 'unit'}`;

  async function handleSubmit(
    event: SubmitEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (disabled) return;
    setFormError(null);

    if (!location.retailerId) {
      setFormError('Choose a retailer before saving this price.');
      return;
    }

    const trimmedPrice = price.trim();
    if (!PRICE_PATTERN.test(trimmedPrice)) {
      setFormError('Enter a price with up to two decimal places.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        productId: product.productId,
        retailerId: location.retailerId,
        storeLocationId: location.storeLocationId || null,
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
        <RetailerStoreFields
          value={location}
          onChange={(next) => {
            setLocation(next);
            setFormError(null);
          }}
          stores={stores}
          onStoreCreated={onStoreCreated}
          disabled={disabled}
        />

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
                {formatMoney(price, currencyCode)} for {packageSize} ={' '}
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
        <Button type="submit" disabled={disabled}>
          {isSubmitting ? 'Saving…' : 'Save price'}
        </Button>
      </div>
    </form>
  );
}
