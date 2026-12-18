// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import IngredientRow from '../components/IngredientRow';
import type { Ingredient } from '../types';

const longName = 'Kroger® Pure Cane Granulated Sugar, Extra Fine, Family Size';

const ingredient: Ingredient = {
  ingredientId: 'i1',
  name: longName,
  categoryId: 1,
  category: { categoryId: 1, name: 'Baking' },
  description: null,
  userId: 'u1',
  version: 1,
};

function renderRow(onEdit = vi.fn()) {
  render(
    <MemoryRouter initialEntries={['/ingredients']}>
      <Routes>
        <Route
          path="/ingredients"
          element={
            <ul>
              <IngredientRow
                ingredient={ingredient}
                showActions
                productCount={2}
                priceCount={0}
                onEdit={onEdit}
                onDelete={vi.fn()}
              />
            </ul>
          }
        />
        <Route path="/ingredients/:id" element={<h1>Ingredient detail</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  return { row: screen.getByRole('listitem'), onEdit };
}

describe('IngredientRow', () => {
  afterEach(cleanup);

  // jsdom has no layout, so a 390px viewport can't be measured; the classes
  // are what keep a long name readable on a phone.
  it('wraps a long name to two lines and never truncates it', () => {
    const { row } = renderRow();
    const name = within(row).getByText(longName);

    expect(name.className).toContain('line-clamp-2');
    expect(row.querySelector('.truncate')).toBeNull();
    expect(within(row).getByText('Baking · 2 products')).toBeTruthy();
    expect(within(row).getByText('No price yet')).toBeTruthy();
  });

  it('opens the detail page from a real link with a colored focus outline', async () => {
    const user = userEvent.setup();
    const { row } = renderRow();
    const link = within(row).getByRole('link', { name: longName });

    expect(link.getAttribute('href')).toBe('/ingredients/i1');
    expect(link.className).toContain('focus-visible:outline-primary');

    await user.click(link);
    expect(
      screen.getByRole('heading', { name: 'Ingredient detail' }),
    ).toBeTruthy();
  });

  it('opens the actions menu without opening the detail page', async () => {
    const user = userEvent.setup();
    const { row, onEdit } = renderRow();

    await user.click(
      within(row).getByRole('button', {
        name: `More actions for ${longName}`,
      }),
    );
    await user.click(within(row).getByRole('button', { name: 'Edit' }));

    expect(onEdit).toHaveBeenCalledWith(ingredient);
    expect(
      screen.queryByRole('heading', { name: 'Ingredient detail' }),
    ).toBeNull();
  });
});
