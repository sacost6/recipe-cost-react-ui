import { apiRequest } from '../../lib/http';
import { endpoints } from '../../lib/endpoints';
import type {
  CreateIngredientInput,
  Ingredient,
  IngredientCategory,
  UpdateIngredientInput,
} from './types';
import type {
  IngredientConversionCheck,
  IngredientDensity,
  UsdaDensitySuggestion,
  UsdaFoodSearchResult,
} from './types/densityTypes';

export function listIngredients(): Promise<Ingredient[]> {
  return apiRequest<Ingredient[]>(endpoints.ingredients.list);
}

export function createIngredient(
  input: CreateIngredientInput,
): Promise<Ingredient> {
  return apiRequest<Ingredient>(endpoints.ingredients.create, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateIngredient(
  id: Ingredient['ingredientId'],
  input: UpdateIngredientInput,
): Promise<Ingredient> {
  return apiRequest<Ingredient>(endpoints.ingredients.detail(id), {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteIngredient(
  id: Ingredient['ingredientId'],
): Promise<void> {
  return apiRequest<void>(endpoints.ingredients.detail(id), {
    method: 'DELETE',
  });
}

export function listIngredientCategories(): Promise<IngredientCategory[]> {
  return apiRequest<IngredientCategory[]>(endpoints.categories.list);
}

export function getIngredientDensity(
  ingredientId: string,
): Promise<IngredientDensity | null> {
  return apiRequest<IngredientDensity | null>(
    endpoints.ingredients.density(ingredientId),
  );
}

export function searchUsdaFoodsForIngredient(
  ingredientId: string,
  query: string,
): Promise<UsdaFoodSearchResult[]> {
  return apiRequest<UsdaFoodSearchResult[]>(
    endpoints.ingredients.densitySearch(ingredientId),
    { method: 'POST', body: JSON.stringify({ query }) },
  );
}

export function getUsdaDensitySuggestionsForIngredient(
  ingredientId: string,
  fdcId: number,
): Promise<UsdaDensitySuggestion[]> {
  return apiRequest<UsdaDensitySuggestion[]>(
    endpoints.ingredients.densitySuggestions(ingredientId, fdcId),
  );
}

/** Confirms a USDA portion. Leave refusePercent out to keep USDA's refuse. */
export function saveIngredientDensity(
  ingredientId: string,
  input: { fdcId: number; portionId: number; refusePercent?: string },
): Promise<IngredientDensity> {
  return apiRequest<IngredientDensity>(
    endpoints.ingredients.density(ingredientId),
    { method: 'PUT', body: JSON.stringify(input) },
  );
}

/**
 * Changes the refuse. On the shared default this saves a copy as the user's
 * own, leaving the default as USDA gives it.
 */
export function updateIngredientDensityRefuse(
  ingredientId: string,
  refusePercent: string,
): Promise<IngredientDensity> {
  return apiRequest<IngredientDensity>(
    endpoints.ingredients.density(ingredientId),
    { method: 'PATCH', body: JSON.stringify({ refusePercent }) },
  );
}

/** Deletes the user's own density; the shared default, if any, applies again. */
export function deleteIngredientDensity(ingredientId: string): Promise<void> {
  return apiRequest<void>(endpoints.ingredients.density(ingredientId), {
    method: 'DELETE',
  });
}

/** Whether each recipe use of the ingredient converts to each of its products. */
export function getIngredientConversionCheck(
  ingredientId: string,
): Promise<IngredientConversionCheck> {
  return apiRequest<IngredientConversionCheck>(
    endpoints.ingredients.conversionCheck(ingredientId),
  );
}
