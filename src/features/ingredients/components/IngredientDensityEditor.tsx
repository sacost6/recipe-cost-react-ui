import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import Button from '../../../components/Button';
import {
  deleteIngredientDensity,
  getIngredientDensity,
  getUsdaDensitySuggestionsForIngredient,
  saveIngredientDensity,
  searchUsdaFoodsForIngredient,
  updateIngredientDensityRefuse,
} from '../api';
import type {
  IngredientDensity,
  UsdaDensitySuggestion,
  UsdaFoodSearchResult,
} from '../types/densityTypes';
import { formatDensity, formatQuantity } from '../utils/formatters';

// As the server stores it: 0 up to 99.99, with at most two decimal places.
const REFUSE_PATTERN = /^\d{1,2}(?:\.\d{1,2})?$/;
const REFUSE_ERROR =
  'Enter a refuse from 0 to 99.99%, with up to two decimal places.';

// USDA's description of what's discarded, unless the refuse was set to 0.
function describeRefuse(
  refusePercent: string,
  refuseDescription: string | null,
): string {
  const value = Number(refusePercent);
  const percent = formatQuantity(value);
  return value > 0 && refuseDescription
    ? `Refuse ${percent}% · ${refuseDescription}`
    : `Refuse ${percent}%`;
}

interface IngredientDensityEditorProps {
  ingredientId: string;
  ingredientName: string;
  density: IngredientDensity | null;
  isLoading: boolean;
  loadError?: string | null;
  onDensityChange: (density: IngredientDensity | null) => void;
}

/**
 * Finds a USDA food, lets the user pick a volume portion, and saves the
 * resulting density to the ingredient. Used on the ingredient page and in the
 * recipe builder's density drawer.
 */
export default function IngredientDensityEditor({
  ingredientId,
  ingredientName,
  density,
  isLoading,
  loadError = null,
  onDensityChange,
}: IngredientDensityEditorProps) {
  const searchId = useId();
  const refuseId = useId();
  const refuseEditId = useId();
  const [query, setQuery] = useState(ingredientName);
  const [foods, setFoods] = useState<UsdaFoodSearchResult[]>([]);
  const [selectedFood, setSelectedFood] = useState<UsdaFoodSearchResult | null>(
    null,
  );
  const [suggestions, setSuggestions] = useState<UsdaDensitySuggestion[]>([]);
  const [selectedPortionId, setSelectedPortionId] = useState('');
  // Refuse to save with a new match, prefilled with USDA's for the food.
  const [refuseInput, setRefuseInput] = useState('0');
  // Refuse being edited on the saved density, or null when not editing.
  const [refuseEdit, setRefuseEdit] = useState<string | null>(null);
  const [isSavingRefuse, setIsSavingRefuse] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSearching || query.trim().length < 2) return;

    setError(null);
    setMessage(null);
    setSelectedFood(null);
    setSuggestions([]);
    setSelectedPortionId('');
    setIsSearching(true);
    try {
      const results = await searchUsdaFoodsForIngredient(
        ingredientId,
        query.trim(),
      );
      setFoods(results);
      if (results.length === 0)
        setMessage('No USDA foods matched that search.');
    } catch (searchError) {
      setError(
        searchError instanceof Error
          ? searchError.message
          : 'Unable to search USDA foods.',
      );
    } finally {
      setIsSearching(false);
    }
  }

  async function handleSelectFood(food: UsdaFoodSearchResult) {
    setError(null);
    setMessage(null);
    setSelectedFood(food);
    setSuggestions([]);
    setSelectedPortionId('');
    setIsLoadingSuggestions(true);
    try {
      const results = await getUsdaDensitySuggestionsForIngredient(
        ingredientId,
        food.fdcId,
      );
      setSuggestions(results);
      // USDA gives refuse per food, so every portion carries the same value.
      setRefuseInput(results[0]?.refusePercent ?? '0');
      if (results.length === 0) {
        setMessage(
          'USDA has no supported volume portions for this food. Choose another match.',
        );
      }
    } catch (suggestionError) {
      setError(
        suggestionError instanceof Error
          ? suggestionError.message
          : 'Unable to load USDA portion data.',
      );
    } finally {
      setIsLoadingSuggestions(false);
    }
  }

  async function handleConfirm() {
    if (!selectedFood || !selectedPortionId || isSaving) return;
    setError(null);
    setMessage(null);
    const refusePercent = refuseInput.trim();
    if (!REFUSE_PATTERN.test(refusePercent)) {
      setError(REFUSE_ERROR);
      return;
    }
    setIsSaving(true);
    try {
      const saved = await saveIngredientDensity(ingredientId, {
        fdcId: selectedFood.fdcId,
        portionId: Number(selectedPortionId),
        refusePercent,
      });
      setMessage('USDA density confirmed and saved for this ingredient.');
      setFoods([]);
      setSelectedFood(null);
      setSuggestions([]);
      setSelectedPortionId('');
      setRefuseEdit(null);
      onDensityChange(saved);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Unable to save the USDA density.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveRefuse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (refuseEdit === null || isSavingRefuse) return;
    setError(null);
    setMessage(null);
    const refusePercent = refuseEdit.trim();
    if (!REFUSE_PATTERN.test(refusePercent)) {
      setError(REFUSE_ERROR);
      return;
    }
    setIsSavingRefuse(true);
    try {
      const saved = await updateIngredientDensityRefuse(
        ingredientId,
        refusePercent,
      );
      setMessage('Refuse saved for this ingredient.');
      setRefuseEdit(null);
      onDensityChange(saved);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Unable to save the refuse.',
      );
    } finally {
      setIsSavingRefuse(false);
    }
  }

  async function handleDelete() {
    if (!density || density.source !== 'user' || isDeleting) return;
    setError(null);
    setMessage(null);
    setIsDeleting(true);
    try {
      await deleteIngredientDensity(ingredientId);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Unable to remove the confirmed density.',
      );
      setIsDeleting(false);
      return;
    }

    setRefuseEdit(null);
    if (!density.hasSharedDefault) {
      setMessage('Confirmed density removed.');
      onDensityChange(null);
      setIsDeleting(false);
      return;
    }
    try {
      onDensityChange(await getIngredientDensity(ingredientId));
      setMessage("Your density was removed. USDA's default applies again.");
    } catch {
      onDensityChange(null);
      setError(
        "Your density was removed, but USDA's default couldn't be loaded. Reload the page to see it.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const shownError = error ?? loadError;

  return (
    <div className="space-y-4">
      {shownError && (
        <p role="alert" className="text-sm text-red-700">
          {shownError}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-text">
          {message}
        </p>
      )}

      {isLoading ? (
        <p role="status" className="text-sm text-muted">
          Loading saved conversion…
        </p>
      ) : density ? (
        <div className="space-y-3 rounded-lg border border-border p-4">
          <div>
            <p className="font-medium text-text">
              {density.source === 'shared'
                ? 'USDA default'
                : 'Confirmed USDA match'}
            </p>
            <p className="text-sm text-text">{density.foodDescription}</p>
            <p className="text-sm text-muted">
              {density.portionDescription} ·{' '}
              {formatQuantity(Number(density.gramWeight))} g ·{' '}
              {formatDensity(density.densityGramsPerMl)} g/mL
            </p>
            <p className="text-sm text-muted">
              {describeRefuse(density.refusePercent, density.refuseDescription)}
            </p>
            <p className="text-xs text-muted">
              {density.dataType}, FDC {density.fdcId};{' '}
              {density.source === 'shared'
                ? 'shared default for this ingredient'
                : `confirmed ${new Date(density.confirmedAt).toLocaleDateString()}`}
            </p>
          </div>

          {refuseEdit !== null ? (
            <form
              onSubmit={(event) => void handleSaveRefuse(event)}
              className="space-y-2"
            >
              <label
                htmlFor={refuseEditId}
                className="block text-sm font-medium text-text"
              >
                Refuse (%)
              </label>
              <p className="text-xs text-muted">
                The share of what you buy that gets thrown away, like peel or
                stems. Recipe costs include it, since you pay for it.
                {density.source === 'shared' &&
                  " Saving makes this density your own; USDA's default stays available."}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id={refuseEditId}
                  inputMode="decimal"
                  maxLength={5}
                  value={refuseEdit}
                  disabled={isSavingRefuse}
                  onChange={(event) => setRefuseEdit(event.target.value)}
                  className="w-24 rounded-lg border border-input-border bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text"
                />
                <Button type="submit" disabled={isSavingRefuse}>
                  {isSavingRefuse ? 'Saving…' : 'Save refuse'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isSavingRefuse}
                  onClick={() => setRefuseEdit(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={isDeleting || isSaving}
                onClick={() =>
                  setRefuseEdit(formatQuantity(Number(density.refusePercent)))
                }
              >
                Change refuse
              </Button>
              {density.source === 'user' && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isDeleting || isSaving}
                  onClick={() => void handleDelete()}
                >
                  {isDeleting
                    ? 'Removing…'
                    : density.hasSharedDefault
                      ? "Use USDA's default"
                      : 'Remove conversion'}
                </Button>
              )}
            </div>
          )}
        </div>
      ) : null}

      <form
        onSubmit={(event) => void handleSearch(event)}
        className="space-y-3"
      >
        <div>
          <label
            htmlFor={searchId}
            className="mb-1.5 block text-sm font-medium text-text"
          >
            Search USDA FoodData Central
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={searchId}
              value={query}
              maxLength={200}
              minLength={2}
              disabled={isSearching || isLoadingSuggestions || isSaving}
              onChange={(event) => setQuery(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-input-border bg-surface px-3 py-2.5 text-sm text-text"
            />
            <Button
              type="submit"
              variant="secondary"
              disabled={
                isLoading ||
                isSearching ||
                isLoadingSuggestions ||
                isSaving ||
                query.trim().length < 2
              }
            >
              {isSearching ? 'Searching…' : 'Search foods'}
            </Button>
          </div>
        </div>
      </form>

      {foods.length > 0 && !selectedFood && (
        <div className="space-y-2" aria-label="USDA food matches">
          <h3 className="text-sm font-semibold text-text">
            Choose the closest match
          </h3>
          <ul className="space-y-2">
            {foods.map((food) => (
              <li key={food.fdcId}>
                <button
                  type="button"
                  disabled={isLoadingSuggestions || isSaving}
                  onClick={() => void handleSelectFood(food)}
                  className="w-full rounded-lg border border-border p-3 text-left transition-colors hover:bg-butter/15 disabled:opacity-50"
                >
                  <span className="block font-medium text-text">
                    {food.description}
                  </span>
                  <span className="block text-sm text-muted">
                    {food.dataType}
                    {food.brandOwner ? ` · ${food.brandOwner}` : ''} · FDC{' '}
                    {food.fdcId}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isLoadingSuggestions && (
        <p role="status" className="text-sm text-muted">
          Loading USDA portion measurements…
        </p>
      )}

      {selectedFood && suggestions.length > 0 && (
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold text-text">Choose a volume portion</h3>
            <p className="text-sm text-muted">{selectedFood.description}</p>
          </div>
          <div className="space-y-2">
            {suggestions.map((suggestion) => (
              <label
                key={suggestion.portionId}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3"
              >
                <input
                  type="radio"
                  name={`density-portion-${ingredientId}`}
                  value={suggestion.portionId}
                  checked={selectedPortionId === String(suggestion.portionId)}
                  disabled={isSaving}
                  onChange={(event) => setSelectedPortionId(event.target.value)}
                  className="mt-1"
                />
                <span className="min-w-0 text-sm">
                  <span className="block font-medium text-text">
                    {suggestion.portionDescription}
                  </span>
                  <span className="block text-muted">
                    {formatQuantity(Number(suggestion.gramWeight))} g per
                    measured portion ·{' '}
                    {formatDensity(suggestion.densityGramsPerMl)} g/mL
                  </span>
                </span>
              </label>
            ))}
          </div>
          <div>
            <label
              htmlFor={refuseId}
              className="mb-1.5 block text-sm font-medium text-text"
            >
              Refuse (%)
            </label>
            <input
              id={refuseId}
              inputMode="decimal"
              maxLength={5}
              value={refuseInput}
              disabled={isSaving}
              onChange={(event) => setRefuseInput(event.target.value)}
              className="w-24 rounded-lg border border-input-border bg-surface px-3 py-2 font-mono text-sm tabular-nums text-text"
            />
            <p className="mt-1 text-xs text-muted">
              {Number(suggestions[0].refusePercent) > 0
                ? `USDA lists ${formatQuantity(Number(suggestions[0].refusePercent))}% refuse for this food${suggestions[0].refuseDescription ? ` (${suggestions[0].refuseDescription})` : ''}.`
                : 'USDA lists no refuse for this food.'}{' '}
              Recipe costs include the part you throw away, since you pay for
              it. Use 0 if you buy it already trimmed.
            </p>
          </div>
          <p className="text-xs text-muted">
            Check that the USDA food and portion match your ingredient before
            confirming. The density applies to every recipe that uses this
            ingredient.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              disabled={!selectedPortionId || isSaving}
              onClick={() => void handleConfirm()}
            >
              {isSaving ? 'Saving…' : 'Confirm density'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isSaving}
              onClick={() => {
                setSelectedFood(null);
                setSuggestions([]);
                setSelectedPortionId('');
              }}
            >
              Choose another food
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
