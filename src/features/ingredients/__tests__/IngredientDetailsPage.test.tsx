// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  deleteIngredientDensity,
  getIngredientConversionCheck,
  getIngredientDensity,
  updateIngredientDensityRefuse,
} from '../api';
import { IngredientContext } from '../IngredientsContext';
import type { IngredientContextType } from '../IngredientsContext';
import type { Ingredient } from '../types';
import type {
  ConversionCheckProduct,
  ConversionCheckUse,
  IngredientDensity,
} from '../types/densityTypes';
import { RecipeContext } from '../../recipes/RecipeContext';
import type { RecipeContextType } from '../../recipes/RecipeContext';
import type { Recipe } from '../../recipes/types';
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
  updateIngredientDensityRefuse: vi.fn(),
  deleteIngredientDensity: vi.fn(),
  getIngredientConversionCheck: vi.fn(),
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

const cup: Unit = {
  unitId: 4,
  name: 'cup',
  abbreviation: 'cup',
  unitType: 'volume',
  conversionToBase: '236.588',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const lemonade: Recipe = {
  recipeId: 'r9',
  userId: 'u1',
  name: 'Lemonade',
  description: null,
  instructions: '',
  servings: 4,
  version: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

// Lemonade's cup of sugar, as the conversion check reports it against the
// product sold by the pound.
function sugarInCups(
  result: Pick<ConversionCheckProduct, 'route' | 'missing'>,
  packageUnit: Unit = pound,
): ConversionCheckUse {
  return {
    recipeIngredientId: 'ri1',
    recipeId: lemonade.recipeId,
    recipeName: lemonade.name,
    unitId: cup.unitId,
    unitType: 'volume',
    unit: 'cup',
    products: [
      {
        productId: 'p1',
        productName: 'Kroger® Pure Cane Granulated Sugar',
        unitId: packageUnit.unitId,
        unitType: packageUnit.unitType,
        unit: packageUnit.abbreviation,
        ...result,
      },
    ],
  };
}

// A shared USDA default and the user's own copy of it. Sugar has no refuse;
// it gets some here to show how refuse reads.
const sharedSugarDensity: IngredientDensity = {
  densityId: 'd0',
  ingredientId: sugar.ingredientId,
  userId: null,
  densityGramsPerMl: '0.845350568',
  fdcId: 169655,
  dataType: 'SR Legacy',
  foodDescription: 'Sugars, granulated',
  portionId: 85288,
  portionAmount: '1.000000000',
  portionDescription: '1 cup',
  measureUnit: 'cup',
  gramWeight: '200.000000000',
  refusePercent: '10.00',
  refuseDescription: 'Stem ends, sprouts and defects',
  confirmedAt: '2026-12-01T00:00:00.000Z',
  source: 'shared',
  hasSharedDefault: true,
};
const ownSugarDensity: IngredientDensity = {
  ...sharedSugarDensity,
  densityId: 'd1',
  userId: 'u1',
  refusePercent: '0.00',
  confirmedAt: '2026-12-08T12:00:00.000Z',
  source: 'user',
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

function renderPage({
  recipes = [],
  locationState,
}: { recipes?: Recipe[]; locationState?: unknown } = {}) {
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
    recipes,
    isLoading: false,
    error: null,
    refreshRecipes: vi.fn(),
    addRecipe: vi.fn(),
    deleteRecipe: vi.fn(),
    updateRecipe: vi.fn(),
  };

  return render(
    <MemoryRouter
      initialEntries={[{ pathname: '/ingredients/i1', state: locationState }]}
    >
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
    vi.mocked(getIngredientDensity).mockResolvedValue(null);
    vi.mocked(getIngredientConversionCheck).mockResolvedValue({ uses: [] });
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

  it('opens the density section when a recipe uses cups and the product is sold by weight', async () => {
    vi.mocked(listProducts).mockResolvedValue([savedProduct]);
    vi.mocked(listUnits).mockResolvedValue([pound, cup]);
    vi.mocked(getIngredientConversionCheck).mockResolvedValue({
      uses: [sugarInCups({ route: null, missing: 'density' })],
    });
    renderPage({ recipes: [lemonade] });

    const reason =
      'Lemonade measures it by volume, but its products are sold by weight.';
    const density = (
      await screen.findByRole('heading', {
        name: 'Volume to weight conversion',
      })
    ).closest('details') as HTMLDetailsElement;
    expect(await within(density).findByText(reason)).toBeTruthy();
    expect(within(density).getByText('Needed')).toBeTruthy();
    expect(density.open).toBe(true);

    const costing = screen
      .getByRole('heading', { name: 'Costing status' })
      .closest('section') as HTMLElement;
    expect(within(costing).getByText('Needed')).toBeTruthy();
    expect(
      within(costing).getByRole('button', { name: 'Set density' }),
    ).toBeTruthy();
    expect(screen.getByText(/density needed/)).toBeTruthy();
    expect(within(costing).getByText('1 recipe')).toBeTruthy();
    expect(getIngredientConversionCheck).toHaveBeenCalledWith(
      sugar.ingredientId,
    );
  });

  it('does not ask for density when an ingredient conversion links cups to the package unit', async () => {
    vi.mocked(listProducts).mockResolvedValue([savedProduct]);
    vi.mocked(listUnits).mockResolvedValue([pound, cup]);
    vi.mocked(getIngredientConversionCheck).mockResolvedValue({
      uses: [sugarInCups({ route: 'conversion', missing: null })],
    });
    renderPage({ recipes: [lemonade] });

    const density = (
      await screen.findByRole('heading', {
        name: 'Volume to weight conversion',
      })
    ).closest('details') as HTMLDetailsElement;
    expect(
      await within(density).findByText(
        'Its own unit conversions already cover how your recipes measure it.',
      ),
    ).toBeTruthy();
    expect(within(density).getByText('Not needed')).toBeTruthy();
    expect(density.open).toBe(false);
    expect(screen.queryByRole('button', { name: 'Set density' })).toBeNull();
  });

  it('rounds a saved density for reading', async () => {
    // numeric(18, 9) columns come back with every place filled.
    vi.mocked(getIngredientDensity).mockResolvedValue({
      ...ownSugarDensity,
      hasSharedDefault: false,
    });
    renderPage({});

    const density = (
      await screen.findByRole('heading', {
        name: 'Volume to weight conversion',
      })
    ).closest('details') as HTMLDetailsElement;
    expect(
      await within(density).findByText('1 cup · 200 g · 0.845 g/mL'),
    ).toBeTruthy();
    expect(within(density).getByText('Refuse 0%')).toBeTruthy();
    expect(within(density).getByText('Confirmed USDA match')).toBeTruthy();
    expect(
      within(density).getByRole('button', { name: 'Remove conversion' }),
    ).toBeTruthy();
  });

  it('labels the USDA default, and saves a changed refuse as the user’s own', async () => {
    const user = userEvent.setup();
    vi.mocked(getIngredientDensity).mockResolvedValue(sharedSugarDensity);
    vi.mocked(updateIngredientDensityRefuse).mockResolvedValue(ownSugarDensity);
    renderPage({});

    const density = (
      await screen.findByRole('heading', {
        name: 'Volume to weight conversion',
      })
    ).closest('details') as HTMLDetailsElement;
    expect(
      await within(density).findByText(
        'Refuse 10% · Stem ends, sprouts and defects',
      ),
    ).toBeTruthy();
    // The chip and the saved card both say where the density comes from.
    expect(within(density).getAllByText('USDA default')).toHaveLength(2);
    expect(
      within(density).getByText(/shared default for this ingredient/),
    ).toBeTruthy();
    // The shared default can't be removed, only replaced or changed.
    expect(
      within(density).queryByRole('button', { name: 'Remove conversion' }),
    ).toBeNull();

    await user.click(
      within(density).getByRole('button', { name: 'Change refuse' }),
    );
    const refuse = within(density).getByLabelText('Refuse (%)');
    expect((refuse as HTMLInputElement).value).toBe('10');
    await user.clear(refuse);
    await user.type(refuse, '100');
    await user.click(
      within(density).getByRole('button', { name: 'Save refuse' }),
    );
    expect(
      within(density).getByText(
        'Enter a refuse from 0 to 99.99%, with up to two decimal places.',
      ),
    ).toBeTruthy();
    expect(updateIngredientDensityRefuse).not.toHaveBeenCalled();

    await user.clear(refuse);
    await user.type(refuse, '0');
    await user.click(
      within(density).getByRole('button', { name: 'Save refuse' }),
    );

    expect(updateIngredientDensityRefuse).toHaveBeenCalledWith(
      sugar.ingredientId,
      '0',
    );
    expect(await within(density).findByText('Refuse 0%')).toBeTruthy();
    expect(within(density).getByText('Confirmed USDA match')).toBeTruthy();
    expect(
      within(density).getByRole('button', { name: "Use USDA's default" }),
    ).toBeTruthy();
  });

  it('goes back to the USDA default when the user removes their own', async () => {
    const user = userEvent.setup();
    vi.mocked(getIngredientDensity)
      .mockResolvedValueOnce(ownSugarDensity)
      .mockResolvedValueOnce(sharedSugarDensity);
    vi.mocked(deleteIngredientDensity).mockResolvedValue(undefined);
    renderPage({});

    const density = (
      await screen.findByRole('heading', {
        name: 'Volume to weight conversion',
      })
    ).closest('details') as HTMLDetailsElement;
    await user.click(
      await within(density).findByRole('button', {
        name: "Use USDA's default",
      }),
    );

    expect(deleteIngredientDensity).toHaveBeenCalledWith(sugar.ingredientId);
    expect(
      await within(density).findByText(
        "Your density was removed. USDA's default applies again.",
      ),
    ).toBeTruthy();
    expect(
      within(density).getByText('Refuse 10% · Stem ends, sprouts and defects'),
    ).toBeTruthy();
    expect(within(density).getAllByText('USDA default')).toHaveLength(2);
  });

  it('says so when the conversion check is unavailable', async () => {
    vi.mocked(getIngredientConversionCheck).mockRejectedValue(
      new Error('Pricing service is unavailable right now.'),
    );
    renderPage({ recipes: [lemonade] });

    const costing = (
      await screen.findByRole('heading', { name: 'Costing status' })
    ).closest('section') as HTMLElement;
    expect(await within(costing).findByText("Couldn't check")).toBeTruthy();
    expect(within(costing).getByText('—')).toBeTruthy();
    expect(
      screen.getByText('Recipe usage is temporarily unavailable.'),
    ).toBeTruthy();
  });

  it('does not ask for density when the recipe and product both use volume', async () => {
    vi.mocked(listProducts).mockResolvedValue([
      { ...savedProduct, packageUnitId: cup.unitId },
    ]);
    vi.mocked(listUnits).mockResolvedValue([pound, cup]);
    vi.mocked(getIngredientConversionCheck).mockResolvedValue({
      uses: [sugarInCups({ route: 'standard', missing: null }, cup)],
    });
    renderPage({ recipes: [lemonade] });

    const density = (
      await screen.findByRole('heading', {
        name: 'Volume to weight conversion',
      })
    ).closest('details') as HTMLDetailsElement;
    expect(await within(density).findByText('Not needed')).toBeTruthy();
    expect(density.open).toBe(false);
    expect(screen.queryByRole('button', { name: 'Set density' })).toBeNull();
  });

  it('opens and scrolls to the density section when asked to on arrival', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 0;
    });
    renderPage({ locationState: { openDensity: true } });

    const density = (
      await screen.findByRole('heading', {
        name: 'Volume to weight conversion',
      })
    ).closest('details') as HTMLDetailsElement;
    expect(density.open).toBe(true);
    expect(scrollIntoView).toHaveBeenCalled();
    vi.unstubAllGlobals();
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
