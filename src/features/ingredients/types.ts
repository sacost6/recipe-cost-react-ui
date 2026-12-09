export interface Ingredient {
  ingredientId: string;
  name: string;
  categoryId: number | null;
  category: IngredientCategory | null;
  description: string | null;
  userId: string | null;
  version: number;
}

export interface CreateIngredientInput {
  name: string;
  categoryId?: number | null;
  description?: string | null;
}

/** The product and price recorded alongside a new ingredient. */
export interface FirstPriceInput {
  productName: string;
  packageQuantity: string;
  packageUnitId: number;
  retailerId: string;
  storeLocationId: string | null;
  price: string;
  recordedAt: string;
}

export interface IngredientCategory {
  categoryId: number;
  name: string;
}

export type IngredientUnit = 'lbs' | 'oz' | 'kg' | 'g' | 'gal' | 'units';

export type UpdateIngredientInput = Partial<CreateIngredientInput> & {
  version: number;
};
