// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { IngredientContext } from '../IngredientsContext';
import type { IngredientContextType } from '../IngredientsContext';
import type { Ingredient } from '../types';
import { RecipeContext } from '../../recipes/RecipeContext';
import type { RecipeContextType } from '../../recipes/RecipeContext';
import { ProductProvider } from '../../products/ProductProvider';
import {
  createProduct,
  listProducts,
  listUnits,
} from '../../products/api/product_api';
import {
  listProductPrices,
  listUserProductPrices,
} from '../../products/api/product_price_api';
import type { Product, Unit } from '../../products/types/productTypes';
import type { ProductPrice } from '../../products/types/productPriceTypes';
import type { StoreLocation } from '../../products/types/storeLocationTypes';
import { formatProductLabel } from '../../products/utils/productLabel';
import IngredientDetailsPage from '../pages/IngredientDetailsPage';

vi.mock('../api', () => ({
  getIngredientDensity: vi.fn().mockResolvedValue(null),
  searchUsdaFoodsForIngredient: vi.fn().mockResolvedValue([]),
  getUsdaDensitySuggestionsForIngredient: vi.fn().mockResolvedValue([]),
  saveIngredientDensity: vi.fn(),
  deleteIngredientDensity: vi.fn(),
}));

vi.mock('../../recipes/api', () => ({
  listRecipeIngredients: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../products/api/product_api', () => ({
  listProducts: vi.fn(),
  listUnits: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
}));

vi.mock('../../products/api/product_price_api', () => ({
  listUserProductPrices: vi.fn(),
  listProductPrices: vi.fn(),
  createProductPrice: vi.fn(),
}));

vi.mock('../../products/api/store_locations_api', () => ({
  listStoreLocations: vi.fn(async () => [store]),
}));

// Stands in for the Kroger product form: like the real panel, it creates the
// product first and records its Kroger price afterwards.
const krogerPriceSaved = { current: false };
vi.mock('../../products/components/CreateProductPane', async () => {
  const { useProductContext } = await import('../../products/ProductContext');
  return {
    default: function CreateProductPanelStub({
      ingredientId,
      onCreated,
    }: {
      ingredientId: string;
      onCreated: (product: Product, priceMessage?: string) => void;
    }) {
      const { addProduct } = useProductContext();
      return (
        <button
          type="button"
          onClick={async () => {
            const product = await addProduct({
              ingredientId,
              packageUnitId: 1,
              brand: 'Kroger',
              productName: 'Kroger® Pure Cane Granulated Sugar',
              packageQuantity: '4',
              upc: '0001111088318',
            });
            // Let the price overview refetch for the new product before the
            // price exists: this is the race that left the page stale.
            await new Promise((resolve) => setTimeout(resolve, 50));
            krogerPriceSaved.current = true;
            onCreated(product, 'Kroger price $3.29 recorded.');
          }}
        >
          Save stub product
        </button>
      );
    },
  };
});

const store = {
  storeLocationId: 's1',
  retailerId: 'r1',
  retailer: { name: 'Food 4 Less' },
  storeNumber: null,
  krogerLocationId: '123',
  addressLine1: '3039 S Cicero Ave',
  addressLine2: null,
  city: 'Cicero',
  stateCode: 'IL',
  postalCode: null,
  countryCode: 'US',
} satisfies StoreLocation;

const sugar: Ingredient = {
  ingredientId: 'i1',
  name: 'Sugar',
  categoryId: null,
  category: null,
  description: null,
  userId: 'u1',
  version: 1,
};

const pound: Unit = {
  unitId: 1,
  name: 'pound',
  abbreviation: 'lb',
  unitType: 'weight',
  conversionToBase: '453.592',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const savedProduct: Product = {
  productId: 'p1',
  ingredientId: 'i1',
  packageUnitId: 1,
  brand: 'Kroger',
  productName: 'Kroger® Pure Cane Granulated Sugar',
  packageQuantity: '4',
  upc: '0001111088318',
  krogerSyncEnabled: true,
  userId: 'u1',
  version: 1,
};

const krogerPrice: ProductPrice = {
  priceId: 'pr1',
  productId: 'p1',
  retailerId: 'r1',
  storeLocationId: 's1',
  price: '3.29',
  source: 'kroger',
  currencyCode: 'USD',
  recordedAt: '2026-12-05T12:00:00.000Z',
};

function renderPage() {
  const ingredientContext: IngredientContextType = {
    ingredients: [sugar],
    isLoading: false,
    error: null,
    refreshIngredients: vi.fn(),
    addIngredient: vi.fn(),
    deleteIngredient: vi.fn(),
    updateIngredient: vi.fn(),
  };
  const recipeContext: RecipeContextType = {
    recipes: [],
    isLoading: false,
    error: null,
    refreshRecipes: vi.fn(),
    addRecipe: vi.fn(),
    deleteRecipe: vi.fn(),
    updateRecipe: vi.fn(),
  };

  return render(
    <MemoryRouter initialEntries={['/ingredients/i1']}>
      <IngredientContext.Provider value={ingredientContext}>
        <RecipeContext.Provider value={recipeContext}>
          <ProductProvider>
            <Routes>
              <Route
                path="/ingredients/:ingredientId"
                element={<IngredientDetailsPage />}
              />
            </Routes>
          </ProductProvider>
        </RecipeContext.Provider>
      </IngredientContext.Provider>
    </MemoryRouter>,
  );
}

describe('IngredientDetailsPage', () => {
  beforeEach(() => {
    krogerPriceSaved.current = false;
    vi.mocked(listProducts).mockResolvedValue([]);
    vi.mocked(listUnits).mockResolvedValue([pound]);
    vi.mocked(createProduct).mockResolvedValue(savedProduct);
    vi.mocked(listUserProductPrices).mockImplementation(async () =>
      krogerPriceSaved.current ? [krogerPrice] : [],
    );
    vi.mocked(listProductPrices).mockImplementation(async () =>
      krogerPriceSaved.current ? [krogerPrice] : [],
    );
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('shows the Kroger price in costing status right after adding a product', async () => {
    const user = userEvent.setup();
    renderPage();

    const costing = (
      await screen.findByRole('heading', { name: 'Costing status' })
    ).closest('section') as HTMLElement;
    expect(await within(costing).findByText('No price')).toBeTruthy();

    const products = screen
      .getByRole('heading', { name: 'Products' })
      .closest('section') as HTMLElement;
    await user.click(
      await within(products).findByRole('button', { name: 'Add product' }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Save stub product' }),
    );

    expect(await within(costing).findByText('Best unit price')).toBeTruthy();
    expect(within(costing).getByText(/Food 4 Less/)).toBeTruthy();
    expect(within(costing).queryByText('No price')).toBeNull();
    expect(
      await within(products).findByText(/\$3\.29 · \$0\.0018\/g/),
    ).toBeTruthy();
  });
});

describe('formatProductLabel', () => {
  it('does not repeat a brand the product name already starts with', () => {
    expect(
      formatProductLabel({
        brand: 'Kroger',
        productName: 'Kroger® Pure Cane Granulated Sugar',
      }),
    ).toBe('Kroger® Pure Cane Granulated Sugar');
  });

  it('prefixes the brand otherwise', () => {
    expect(
      formatProductLabel({ brand: 'Fairlife', productName: '2% milk' }),
    ).toBe('Fairlife 2% milk');
    expect(formatProductLabel({ brand: null, productName: '2% milk' })).toBe(
      '2% milk',
    );
  });
});
