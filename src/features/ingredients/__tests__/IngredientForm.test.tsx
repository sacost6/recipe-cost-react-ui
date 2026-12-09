// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import IngredientForm from '../components/IngredientForm';
import type { Unit } from '../../products/types/productTypes';
import type { StoreLocation } from '../../products/types/storeLocationTypes';

const store = {
  storeLocationId: 'store-1',
  retailerId: 'kroger',
  retailer: { name: 'Kroger' },
  addressLine1: '1 High St',
  city: 'Columbus',
  stateCode: 'OH',
} as StoreLocation;
const otherStore = {
  storeLocationId: 'store-2',
  retailerId: 'aldi',
  retailer: { name: 'Aldi' },
  addressLine1: '2 Low St',
  city: 'Dayton',
  stateCode: 'OH',
} as StoreLocation;

vi.mock('../../products/api/store_locations_api', () => ({
  listStoreLocations: vi.fn(() => Promise.resolve([store, otherStore])),
  listRetailers: vi.fn(() =>
    Promise.resolve([
      { retailerId: 'aldi', name: 'Aldi', websiteUrl: null },
      { retailerId: 'kroger', name: 'Kroger', websiteUrl: null },
    ]),
  ),
}));

vi.mock('../../users/AuthContext', () => ({
  useAuth: () => ({ user: { defaultStoreLocationId: null } }),
}));

afterEach(cleanup);

const units: Unit[] = [
  {
    unitId: 1,
    name: 'pound',
    abbreviation: 'lb',
    unitType: 'weight',
    conversionToBase: '453.592',
    createdAt: '2026-10-15T00:00:00.000Z',
  },
];

function renderCreateForm(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  render(
    <IngredientForm
      onSubmit={onSubmit}
      categories={[]}
      categoriesReady
      units={units}
      unitsReady
    />,
  );
  return onSubmit;
}

describe('IngredientForm first price', () => {
  it('requires a price when creating an ingredient', async () => {
    const user = userEvent.setup();
    const onSubmit = renderCreateForm();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Flour');
    await user.click(screen.getByRole('button', { name: 'Save Ingredient' }));

    expect(
      await screen.findByText(
        'Price is required in order to calculate recipe costs!',
      ),
    ).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Flour');
    await user.type(screen.getByRole('textbox', { name: 'Price' }), '3.49');
    await user.type(
      screen.getByRole('textbox', { name: 'Package quantity' }),
      '5',
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Package unit' }),
      '1',
    );
    await screen.findByRole('option', { name: 'Kroger' });
  }

  it('requires a retailer for the first price', async () => {
    const user = userEvent.setup();
    const onSubmit = renderCreateForm();

    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Save Ingredient' }));

    expect(
      await screen.findByText('Choose a retailer for this price.'),
    ).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a first price for a retailer without a store location', async () => {
    const user = userEvent.setup();
    const onSubmit = renderCreateForm();

    await fillRequiredFields(user);
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Retailer' }),
      'kroger',
    );
    await user.click(screen.getByRole('button', { name: 'Save Ingredient' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        { name: 'Flour', description: null, categoryId: null },
        expect.objectContaining({
          productName: 'Flour',
          price: '3.49',
          packageQuantity: '5',
          packageUnitId: 1,
          retailerId: 'kroger',
          storeLocationId: null,
        }),
      );
    });
  });

  it("offers only the selected retailer's stores and submits the chosen one", async () => {
    const user = userEvent.setup();
    const onSubmit = renderCreateForm();

    await fillRequiredFields(user);
    const storeSelect = screen.getByRole('combobox', {
      name: 'Store location (optional)',
    });
    expect((storeSelect as HTMLSelectElement).disabled).toBe(true);

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Retailer' }),
      'kroger',
    );
    expect(screen.queryByRole('option', { name: /Dayton/ })).toBeNull();
    await user.selectOptions(storeSelect, 'store-1');
    await user.click(screen.getByRole('button', { name: 'Save Ingredient' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          retailerId: 'kroger',
          storeLocationId: 'store-1',
        }),
      );
    });
  });

  it('does not show the price section when editing', () => {
    render(
      <IngredientForm
        onSubmit={vi.fn()}
        initialValues={{ name: 'Flour' }}
        categories={[]}
        categoriesReady
      />,
    );

    expect(screen.queryByRole('textbox', { name: 'Price' })).toBeNull();
  });
});
