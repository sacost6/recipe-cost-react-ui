// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import RecipeList from '../components/RecipeList';
import type { Recipe, RecipePricingSummary } from '../types';

const longName =
  "Grandma's slow-cooked Sunday tomato and basil soup with croutons";

const recipe = {
  recipeId: 'r1',
  name: longName,
  description: 'Rich and warming.',
  servings: 4,
} as Recipe;

function pricing(
  overrides: Partial<RecipePricingSummary> = {},
): RecipePricingSummary {
  return {
    recipeId: 'r1',
    recipeName: longName,
    storeLocationId: 's1',
    servings: 4,
    knownSubtotal: '14',
    totalCost: '14',
    costPerServing: '3.5',
    currencyCode: 'USD',
    isComplete: true,
    missingLineCount: 0,
    lineCount: 3,
    ...overrides,
  };
}

function renderList(props: Partial<ComponentProps<typeof RecipeList>> = {}) {
  render(
    <MemoryRouter initialEntries={['/recipes']}>
      <Routes>
        <Route
          path="/recipes"
          element={<RecipeList recipes={[recipe]} search="" {...props} />}
        />
        <Route path="/recipes/:id" element={<h1>Recipe detail</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('RecipeList', () => {
  afterEach(cleanup);

  // jsdom has no layout, so a 390px viewport can't be measured; the classes
  // are what keep a long name readable on a phone.
  it('wraps a long name to two lines and stacks the cost under it on phones', () => {
    renderList({ pricingByRecipeId: new Map([['r1', pricing()]]) });
    const row = screen.getByRole('listitem');
    const name = within(row).getByText(longName);

    expect(name.className).toContain('line-clamp-2');
    expect(row.querySelector('.truncate')).toBeNull();

    const cost = within(row).getByText('$3.50');
    const valueColumn = cost.closest('p')?.parentElement as HTMLElement;
    expect(valueColumn.className).toContain('text-left');
    expect(valueColumn.className).toContain('sm:text-right');
    expect(valueColumn.parentElement?.className).toContain('flex-col');
  });

  it('shows cost per serving as money with fixed fraction digits', () => {
    renderList({ pricingByRecipeId: new Map([['r1', pricing()]]) });
    const cost = screen.getByText('$3.50');

    expect(cost.className).toContain('font-mono');
    expect(cost.className).toContain('tabular-nums');
    expect(screen.getByText('4 servings · Rich and warming.')).toBeTruthy();
  });

  it('shows a lower bound when some lines have no price', () => {
    renderList({
      pricingByRecipeId: new Map([
        [
          'r1',
          pricing({
            isComplete: false,
            knownSubtotal: '5',
            costPerServing: null,
            totalCost: null,
            missingLineCount: 2,
          }),
        ],
      ]),
    });

    expect(screen.getByText('$1.25').parentElement?.textContent).toBe(
      'At least $1.25/ serving',
    );
    expect(screen.getByText('1 of 3 priced')).toBeTruthy();
  });

  it('opens the recipe when the row link is clicked', async () => {
    const user = userEvent.setup();
    renderList();

    const link = screen.getByRole('link', { name: longName });
    expect(link.getAttribute('href')).toBe('/recipes/r1');

    await user.click(link);
    expect(screen.getByRole('heading', { name: 'Recipe detail' })).toBeTruthy();
  });

  it('keeps the add-a-store link clickable above the row link', () => {
    renderList({ hasStore: false });
    const addStore = screen.getByRole('link', { name: 'Add a store' });

    expect(addStore.getAttribute('href')).toBe('/stores?new=1');
    expect(addStore.className).toContain('relative');
  });

  it('shows an empty state when there are no recipes', () => {
    renderList({ recipes: [] });

    expect(screen.getByText('No recipes yet')).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Go to ingredients' }),
    ).toBeTruthy();
  });
});
