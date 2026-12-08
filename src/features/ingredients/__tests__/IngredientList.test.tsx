// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../users/AuthContext';
import type { AuthContexType } from '../../users/types';
import { ProductContext } from '../../products/ProductContext';
import type { ProductContextType } from '../../products/ProductContext';
import CategoryFilterChips from '../components/CategoryFilterChips';
import IngredientList from '../components/IngredientList';
import type { IngredientPriceBest } from '../hooks/useIngredientPriceOverview';
import type { Ingredient } from '../types';
import { buildCategoryFilterOptions } from '../utils/categoryFilter';

function makeIngredient(
  id: string,
  name: string,
  category: { categoryId: number; name: string } | null,
): Ingredient {
  return {
    ingredientId: id,
    name,
    categoryId: category?.categoryId ?? null,
    category,
    description: null,
    userId: 'u1',
    version: 1,
  };
}

const baking = { categoryId: 1, name: 'Baking' };
const dairy = { categoryId: 2, name: 'Dairy' };
const ingredients = [
  makeIngredient('i1', 'Sugar', baking),
  makeIngredient('i2', 'Flour', baking),
  makeIngredient('i3', 'Milk', dairy),
  makeIngredient('i4', 'Salt', null),
];

const sugarBest: IngredientPriceBest = {
  display: '$0.0018/g · Food 4 Less',
  amount: 3.29 / 1814.368,
  unitLabel: 'g',
  currencyCode: 'USD',
  storeName: 'Food 4 Less',
  productId: 'p1',
  productLabel: 'Kroger® Pure Cane Granulated Sugar',
  recordedAt: '2026-12-05T12:00:00.000Z',
  source: 'kroger',
};

function Harness({ onEdit }: { onEdit: (ingredient: Ingredient) => void }) {
  const [filter, setFilter] = useState('');
  return (
    <>
      <CategoryFilterChips
        options={buildCategoryFilterOptions(ingredients)}
        value={filter}
        onChange={setFilter}
      />
      <IngredientList
        ingredients={ingredients}
        search=""
        categoryFilter={filter}
        priceCountByIngredient={new Map([['i1', 1]])}
        bestPriceByIngredient={new Map([['i1', sugarBest]])}
        priceOverviewLoading={false}
        priceOverviewError={null}
        onEdit={onEdit}
        onDelete={vi.fn()}
      />
    </>
  );
}

function renderList(onEdit = vi.fn()) {
  const auth = {
    user: { userId: 'u1', email: 'cook@example.com' },
  } as unknown as AuthContexType;
  const products = {
    products: [],
    units: [],
    isLoading: false,
    error: null,
  } as unknown as ProductContextType;

  render(
    <MemoryRouter>
      <AuthContext.Provider value={auth}>
        <ProductContext.Provider value={products}>
          <Harness onEdit={onEdit} />
        </ProductContext.Provider>
      </AuthContext.Provider>
    </MemoryRouter>,
  );
  return { onEdit };
}

function visibleNames(): string[] {
  return screen
    .getAllByRole('listitem')
    .map((item) => within(item).getByRole('link').textContent ?? '')
    .map((text) => text.replace('→', '').trim());
}

describe('IngredientList ledger', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('builds chips for used categories with counts, uncategorized last', () => {
    expect(buildCategoryFilterOptions(ingredients)).toEqual([
      { value: '', label: 'All', count: 4 },
      { value: '1', label: 'Baking', count: 2 },
      { value: '2', label: 'Dairy', count: 1 },
      { value: 'none', label: 'Uncategorized', count: 1 },
    ]);
  });

  it('filters rows by category chip, including uncategorized', async () => {
    const user = userEvent.setup();
    renderList();

    expect(visibleNames()).toEqual(['Sugar', 'Flour', 'Milk', 'Salt']);

    await user.click(screen.getByRole('button', { name: /Baking/ }));
    expect(
      screen
        .getByRole('button', { name: /Baking/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(visibleNames()).toEqual(['Sugar', 'Flour']);
    expect(screen.getByText(/Showing 2 of 4/)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Uncategorized/ }));
    expect(visibleNames()).toEqual(['Salt']);
  });

  it('shows the best unit price and store on the ledger line', () => {
    renderList();
    const sugarRow = screen
      .getByRole('link', { name: /Sugar/ })
      .closest('li') as HTMLElement;

    expect(within(sugarRow).getByText('$0.0018/g')).toBeTruthy();
    expect(within(sugarRow).getByText(/Baking · Food 4 Less/)).toBeTruthy();

    const saltRow = screen
      .getByRole('link', { name: /Salt/ })
      .closest('li') as HTMLElement;
    expect(within(saltRow).getByText('No price yet')).toBeTruthy();
  });

  it('keeps edit and delete in a per-row actions menu', async () => {
    const user = userEvent.setup();
    const { onEdit } = renderList();

    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();

    await user.click(
      screen.getByRole('button', { name: 'More actions for Sugar' }),
    );
    expect(screen.getByRole('button', { name: 'Delete Sugar' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Edit' }));

    expect(onEdit).toHaveBeenCalledWith(ingredients[0]);
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
  });
});
