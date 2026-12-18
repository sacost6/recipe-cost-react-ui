// @vitest-environment jsdom
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { IngredientContext } from '../../ingredients/IngredientsContext';
import type { IngredientContextType } from '../../ingredients/IngredientsContext';
import {
  getIngredientDensity,
  getUsdaDensitySuggestionsForIngredient,
  saveIngredientDensity,
  searchUsdaFoodsForIngredient,
} from '../../ingredients/api';
import type { Ingredient } from '../../ingredients/types';
import type { IngredientDensity } from '../../ingredients/types/densityTypes';
import { listUnits } from '../../products/api/product_api';
import type { Unit } from '../../products/types/productTypes';
import type { StoreLocation } from '../../products/types/storeLocationTypes';
import { listRecipeIngredients } from '../api';
import RecipeIngredientsPane from '../components/RecipeIngredientsPane';
import type {
  Recipe,
  RecipeIngredient,
  RecipePricing,
  RecipePricingLine,
} from '../types';

vi.mock('../api', () => ({
  createRecipeIngredient: vi.fn(),
  deleteRecipeIngredient: vi.fn(),
  listRecipeIngredients: vi.fn(),
  updateRecipeIngredient: vi.fn(),
}));

vi.mock('../../products/api/product_api', () => ({
  listUnits: vi.fn(),
}));

vi.mock('../../ingredients/api', () => ({
  getIngredientDensity: vi.fn(),
  searchUsdaFoodsForIngredient: vi.fn(),
  getUsdaDensitySuggestionsForIngredient: vi.fn(),
  saveIngredientDensity: vi.fn(),
  deleteIngredientDensity: vi.fn(),
}));

const recipe: Recipe = {
  recipeId: '42',
  userId: '7',
  name: 'Tomato soup',
  description: null,
  instructions: '',
  servings: 4,
  version: 1,
  createdAt: '2026-10-14T12:00:00.000Z',
  updatedAt: '2026-10-14T12:00:00.000Z',
};

const flour: Ingredient = {
  ingredientId: '21',
  name: 'Flour',
  categoryId: null,
  category: null,
  description: null,
  userId: '7',
  version: 1,
};

const cup: Unit = {
  unitId: 4,
  name: 'cup',
  abbreviation: 'cup',
  unitType: 'volume',
  conversionToBase: '236.588',
  createdAt: '2026-10-14T12:00:00.000Z',
};

const each: Unit = {
  unitId: 7,
  name: 'each',
  abbreviation: 'ea',
  unitType: 'count',
  conversionToBase: '1',
  createdAt: '2026-10-14T12:00:00.000Z',
};

const store = {
  storeLocationId: 's1',
  retailerId: 'r1',
  retailer: { name: 'Kroger' },
  storeNumber: null,
  krogerLocationId: '123',
  addressLine1: '1 Main St',
  addressLine2: null,
  city: 'Cincinnati',
  stateCode: 'OH',
  postalCode: null,
  countryCode: 'US',
} satisfies StoreLocation;

const savedDensity: IngredientDensity = {
  densityId: 'd1',
  ingredientId: flour.ingredientId,
  userId: '7',
  densityGramsPerMl: '0.528',
  fdcId: 789,
  dataType: 'SR Legacy',
  foodDescription: 'Wheat flour, white, all-purpose',
  portionId: 55,
  portionAmount: '1',
  portionDescription: '1 cup',
  measureUnit: 'cup',
  gramWeight: '125',
  refusePercent: '0.00',
  refuseDescription: null,
  confirmedAt: '2026-12-08T12:00:00.000Z',
  source: 'user',
  hasSharedDefault: false,
};

function flourLine(unit: Unit): RecipeIngredient {
  return {
    recipeIngredientId: '9',
    recipeId: recipe.recipeId,
    ingredientId: flour.ingredientId,
    quantity: '2.0000',
    unitId: unit.unitId,
    sortOrder: 0,
    ingredient: {
      ingredientId: flour.ingredientId,
      name: flour.name,
      categoryId: null,
      description: null,
      userId: flour.userId,
      version: flour.version,
    },
    unit,
  };
}

function pricingFor(line: Partial<RecipePricingLine>): RecipePricing {
  return {
    recipeId: recipe.recipeId,
    storeLocationId: store.storeLocationId,
    servings: recipe.servings,
    knownSubtotal: '0.00',
    totalCost: null,
    costPerServing: null,
    currencyCode: 'USD',
    isComplete: false,
    lines: [
      {
        recipeIngredientId: '9',
        ingredientId: flour.ingredientId,
        ingredientName: flour.name,
        quantity: '2.0000',
        unit: 'cup',
        productId: null,
        productName: null,
        source: null,
        priceRecordedAt: null,
        cost: null,
        issue: 'missing_conversion',
        skippedProducts: [
          { productId: 'p1', productName: 'Flour 5 lb', missing: 'density' },
        ],
        densityNeeded: true,
        ...line,
      },
    ],
  };
}

const ingredientContext: IngredientContextType = {
  ingredients: [flour],
  isLoading: false,
  error: null,
  refreshIngredients: vi.fn(),
  addIngredient: vi.fn(),
  deleteIngredient: vi.fn(),
  updateIngredient: vi.fn(),
};

function renderPane(pricing: RecipePricing, onLinesChanged = vi.fn()) {
  render(
    <MemoryRouter>
      <IngredientContext.Provider value={ingredientContext}>
        <RecipeIngredientsPane
          recipe={recipe}
          pricing={pricing}
          pricingStore={store}
          onLinesChanged={onLinesChanged}
        />
      </IngredientContext.Provider>
    </MemoryRouter>,
  );
  return onLinesChanged;
}

beforeEach(() => {
  vi.mocked(listUnits).mockResolvedValue([cup, each]);
  vi.mocked(listRecipeIngredients).mockResolvedValue([flourLine(cup)]);
  vi.mocked(getIngredientDensity).mockResolvedValue(null);
  vi.mocked(searchUsdaFoodsForIngredient).mockResolvedValue([
    {
      fdcId: savedDensity.fdcId,
      dataType: savedDensity.dataType,
      description: savedDensity.foodDescription,
    },
  ]);
  vi.mocked(getUsdaDensitySuggestionsForIngredient).mockResolvedValue([
    {
      fdcId: savedDensity.fdcId,
      dataType: savedDensity.dataType,
      foodDescription: savedDensity.foodDescription,
      portionId: savedDensity.portionId,
      portionAmount: savedDensity.portionAmount,
      portionDescription: savedDensity.portionDescription,
      measureUnit: savedDensity.measureUnit,
      gramWeight: savedDensity.gramWeight,
      // Every decimal place, as the pricing service sends it.
      densityGramsPerMl: '0.5283441047162968307597998432',
      ndbNumber: 20081,
      refusePercent: '0',
      refuseDescription: null,
    },
  ]);
  vi.mocked(saveIngredientDensity).mockResolvedValue(savedDensity);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('density prompts in the recipe builder', () => {
  it('sets density in a drawer and recalculates when a line cannot be costed', async () => {
    const user = userEvent.setup();
    const onLinesChanged = renderPane(pricingFor({}));

    await user.click(
      await screen.findByRole('button', {
        name: 'Needs density → Set conversion',
      }),
    );

    const dialog = await screen.findByRole('dialog', {
      name: 'Density for Flour',
    });
    expect(
      within(dialog).getByText(
        'Tomato soup measures Flour by volume, but its products priced at Kroger · Cincinnati, OH are sold by weight. Confirm a density to cost this line.',
      ),
    ).toBeTruthy();

    const search = within(dialog).getByRole('button', { name: 'Search foods' });
    await waitFor(() =>
      expect((search as HTMLButtonElement).disabled).toBe(false),
    );
    await user.click(search);
    await user.click(
      await within(dialog).findByRole('button', {
        name: /Wheat flour, white, all-purpose/,
      }),
    );
    const portion = await within(dialog).findByRole('radio', {
      name: /1 cup/,
    });
    expect(
      within(dialog).getByText('125 g per measured portion · 0.528 g/mL'),
    ).toBeTruthy();
    expect(
      within(dialog).getByText(/USDA lists no refuse for this food\./),
    ).toBeTruthy();
    await user.click(portion);
    await user.click(
      within(dialog).getByRole('button', { name: 'Confirm density' }),
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(saveIngredientDensity).toHaveBeenCalledWith(flour.ingredientId, {
      fdcId: savedDensity.fdcId,
      portionId: savedDensity.portionId,
      refusePercent: '0',
    });
    expect(onLinesChanged).toHaveBeenCalledOnce();
    expect(
      screen.getByText(
        'Density saved for Flour. Costs are updated for every recipe that uses it.',
      ),
    ).toBeTruthy();
  });

  it('flags a costed line whose weight-sold products were left out', async () => {
    const user = userEvent.setup();
    renderPane(pricingFor({ issue: null, cost: '0.44', productId: 'p1' }));

    const note = await screen.findByText(
      /Products sold by weight weren't compared/,
    );
    await user.click(within(note).getByRole('button', { name: 'Set density' }));

    const dialog = await screen.findByRole('dialog', {
      name: 'Density for Flour',
    });
    expect(
      within(dialog).getByText(
        /Some Flour products at Kroger · Cincinnati, OH are sold by weight, so they were left out/,
      ),
    ).toBeTruthy();
  });

  it('does not offer density when it cannot fix the conversion', async () => {
    vi.mocked(listRecipeIngredients).mockResolvedValue([flourLine(each)]);
    renderPane(
      pricingFor({
        skippedProducts: [
          {
            productId: 'p1',
            productName: 'Flour 5 lb',
            missing: 'item_weight',
          },
        ],
        densityNeeded: false,
        unit: 'ea',
      }),
    );

    expect(
      await screen.findByRole('link', {
        name: "Can't convert ea to its products' units → Review products",
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: /density|Set conversion/i }),
    ).toBeNull();
  });

  it('shows no density prompt when nothing was skipped', async () => {
    renderPane(
      pricingFor({
        issue: null,
        cost: '0.44',
        productId: 'p1',
        skippedProducts: [],
        densityNeeded: false,
      }),
    );

    await screen.findByRole('row', { name: /Flour/ });
    expect(screen.queryByText(/weren't compared/)).toBeNull();
    expect(screen.queryByRole('button', { name: /density/i })).toBeNull();
  });
});
