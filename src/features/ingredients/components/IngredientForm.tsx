import React, { useCallback, useState } from 'react';
import Button from '../../../components/Button';
import type { Unit } from '../../products/types/productTypes';
import {
  getLocalDateValue,
  getRecordedAt,
  PRICE_PATTERN,
} from '../../products/utils/priceDates';
import FirstPriceFields from './FirstPriceFields';
import type { FirstPriceDraft } from './FirstPriceFields';
import type {
  Ingredient,
  CreateIngredientInput,
  FirstPriceInput,
  IngredientCategory,
} from '../types';

const PRICE_REQUIRED_MESSAGE =
  'Price is required in order to calculate recipe costs!';

function emptyFirstPrice(): FirstPriceDraft {
  return {
    productName: '',
    price: '',
    packageQuantity: '',
    packageUnitId: '',
    retailerId: '',
    storeLocationId: '',
    recordedDate: getLocalDateValue(new Date()),
  };
}

export interface IngredientFormProps {
  /**
   * `firstPrice` is always provided when creating an ingredient, and never
   * when editing one.
   */
  onSubmit: (
    ingredient: CreateIngredientInput,
    firstPrice?: FirstPriceInput,
  ) => void | Promise<void>;
  initialValues?: Partial<Ingredient>;
  categories: IngredientCategory[];
  categoriesReady: boolean;
  /** Package units for the first price. Required when creating. */
  units?: Unit[];
  unitsReady?: boolean;
  submitLabel?: string;
  onCancel?: () => void;
}

export default function IngredientForm({
  onSubmit,
  initialValues,
  categories,
  categoriesReady,
  units = [],
  unitsReady = true,
  submitLabel = 'Save Ingredient',
  onCancel,
}: IngredientFormProps) {
  const [name, setName] = useState(initialValues?.name ?? '');
  const [description, setDescription] = useState(
    initialValues?.description ?? '',
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    initialValues?.categoryId?.toString() ?? '',
  );
  const isCreating = !initialValues;
  const [firstPrice, setFirstPrice] = useState(emptyFirstPrice);
  const [priceError, setPriceError] = useState<string | null>(null);
  const formReady = categoriesReady && (!isCreating || unitsReady);

  const updateFirstPrice = useCallback((patch: Partial<FirstPriceDraft>) => {
    setFirstPrice((current) => ({ ...current, ...patch }));
    if ('price' in patch) setPriceError(null);
  }, []);

  const resetForm = () => {
    setName('');
    setDescription('');
    setSelectedCategoryId('');
    setFirstPrice((current) => ({
      ...emptyFirstPrice(),
      retailerId: current.retailerId,
      storeLocationId: current.storeLocationId,
    }));
    setPriceError(null);
    setFormError(null);
  };

  /** Validates the first price; returns null and shows an error if invalid. */
  function buildFirstPrice(ingredientName: string): FirstPriceInput | null {
    const price = firstPrice.price.trim();
    if (!price) {
      setPriceError(PRICE_REQUIRED_MESSAGE);
      return null;
    }
    if (!PRICE_PATTERN.test(price) || !/[1-9]/.test(price)) {
      setPriceError('Enter a price greater than 0 with up to two decimals.');
      return null;
    }

    const quantity = firstPrice.packageQuantity.trim();
    // Match the backend's positive decimal format.
    if (!/^\d{1,8}(?:\.\d{1,4})?$/.test(quantity) || !/[1-9]/.test(quantity)) {
      setFormError(
        'Enter a positive package size with up to 8 digits before ' +
          'the decimal and 4 after it.',
      );
      return null;
    }

    const unit = units.find(
      (candidate) => candidate.unitId === Number(firstPrice.packageUnitId),
    );
    if (!unit) {
      setFormError('Select a package unit.');
      return null;
    }

    if (!firstPrice.retailerId) {
      setFormError('Choose a retailer for this price.');
      return null;
    }

    if (!firstPrice.recordedDate) {
      setFormError('Choose the date of this price.');
      return null;
    }

    return {
      productName: firstPrice.productName.trim() || ingredientName,
      packageQuantity: quantity,
      packageUnitId: unit.unitId,
      retailerId: firstPrice.retailerId,
      storeLocationId: firstPrice.storeLocationId || null,
      price,
      recordedAt: getRecordedAt(firstPrice.recordedDate),
    };
  }

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting || !formReady) return;

    setFormError(null);
    setPriceError(null);

    const trimmedName = name.trim();

    if (!trimmedName) {
      setFormError('Enter an ingredient name.');
      return;
    }

    let validFirstPrice: FirstPriceInput | undefined;
    if (isCreating) {
      const built = buildFirstPrice(trimmedName);
      if (!built) return;
      validFirstPrice = built;
    }

    setIsSubmitting(true);

    try {
      await onSubmit(
        {
          name: trimmedName,
          description: description.trim() || null,
          categoryId:
            selectedCategoryId === '' ? null : Number(selectedCategoryId),
        },
        validFirstPrice,
      );

      if (!initialValues) {
        resetForm();
      }
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Unable to save the ingredient.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-surface p-6 rounded-xl border border-border shadow-sm text-left">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-muted mb-1.5"
          >
            Name
          </label>
          <input
            required
            type="text"
            id="name"
            data-autofocus
            value={name}
            maxLength={100}
            disabled={isSubmitting}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2.5 text-sm rounded-lg border border-input-border bg-white text-text focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-colors"
          />
        </div>
        <div>
          <label
            htmlFor="categoryId"
            className="block text-sm font-medium text-muted mb-1.5"
          >
            Category (optional)
          </label>
          <select
            id="categoryId"
            name="categoryId"
            value={selectedCategoryId}
            onChange={(event) => setSelectedCategoryId(event.target.value)}
            disabled={isSubmitting || !categoriesReady}
            className="w-full rounded-lg border border-input-border bg-white px-3 py-2.5 text-sm text-text"
          >
            <option value="">No category</option>
            {categories.map((category) => (
              <option
                key={category.categoryId}
                value={category.categoryId.toString()}
              >
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-muted mb-1.5"
          >
            Description (optional)
          </label>

          <textarea
            id="description"
            name="description"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-input-border bg-white px-3 py-2.5 text-sm text-text"
          />
        </div>

        {isCreating && (
          <FirstPriceFields
            value={firstPrice}
            onChange={updateFirstPrice}
            units={units}
            disabled={isSubmitting || !unitsReady}
            ingredientName={name}
            priceError={priceError}
          />
        )}

        {formError && (
          <p role="alert" className="text-sm text-red-700">
            {formError}
          </p>
        )}

        <div className="pt-3 flex justify-end gap-3">
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            disabled={isSubmitting || !formReady}
          >
            {isSubmitting ? 'Saving...' : submitLabel}
          </Button>
          {onCancel && (
            <Button
              type="button"
              onClick={onCancel}
              variant="secondary"
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
