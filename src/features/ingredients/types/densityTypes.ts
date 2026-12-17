/**
 * The density in use for an ingredient: the user's own confirmed choice, or
 * the shared USDA default when they haven't chosen one.
 */
export interface IngredientDensity {
  densityId: string;
  ingredientId: string;
  // Null on the shared default.
  userId: string | null;
  // Grams per millilitre of the edible part.
  densityGramsPerMl: string;
  fdcId: number;
  dataType: string;
  foodDescription: string;
  portionId: number;
  portionAmount: string;
  portionDescription: string;
  measureUnit: string;
  gramWeight: string;
  // The share of the purchased weight that is discarded (peel, core, seeds).
  // Recipe costs divide by what's left, since the discarded part is paid for.
  refusePercent: string;
  refuseDescription: string | null;
  confirmedAt: string;
  source: 'user' | 'shared';
  // Whether removing the user's own density would fall back to a default.
  hasSharedDefault: boolean;
}

export interface UsdaFoodSearchResult {
  fdcId: number;
  dataType: string;
  description: string;
  brandOwner?: string | null;
}

export interface UsdaDensitySuggestion {
  fdcId: number;
  dataType: string;
  foodDescription: string;
  portionId: number;
  portionAmount: string;
  portionDescription: string;
  measureUnit: string;
  gramWeight: string;
  densityGramsPerMl: string;
  // USDA's refuse for the food, from SR Legacy; '0' when it lists none.
  ndbNumber: number | null;
  refusePercent: string;
  refuseDescription: string | null;
}

/** How a recipe's unit reaches a product's, or what it would need. */
export type ConversionRoute = 'standard' | 'conversion' | 'density';
export type ConversionGap = 'density' | 'item_weight' | 'route';

export interface ConversionCheckProduct {
  productId: string;
  productName: string;
  unitId: number;
  unitType: 'weight' | 'volume' | 'count';
  unit: string;
  route: ConversionRoute | null;
  missing: ConversionGap | null;
}

/** One recipe line that uses the ingredient, checked against each product. */
export interface ConversionCheckUse {
  recipeIngredientId: string;
  recipeId: string;
  recipeName: string;
  unitId: number;
  unitType: 'weight' | 'volume' | 'count';
  unit: string;
  products: ConversionCheckProduct[];
}

export interface IngredientConversionCheck {
  uses: ConversionCheckUse[];
}
