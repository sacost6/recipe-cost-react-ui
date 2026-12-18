// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ListRow from '../ListRow';

function renderRow(props: Partial<ComponentProps<typeof ListRow>> = {}) {
  render(
    <MemoryRouter initialEntries={['/items']}>
      <Routes>
        <Route
          path="/items"
          element={
            <ul>
              <ListRow
                to="/items/olive-oil"
                name="Extra virgin olive oil from a very long product name"
                meta="Oils · 2 products · Kroger"
                value={<span>$2.10/lb</span>}
                {...props}
              />
            </ul>
          }
        />
        <Route path="/items/olive-oil" element={<h1>Olive oil detail</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  return screen.getByRole('listitem');
}

describe('ListRow', () => {
  afterEach(cleanup);

  it('wraps the name to two lines instead of truncating', () => {
    const row = renderRow();
    const link = within(row).getByRole('link', {
      name: 'Extra virgin olive oil from a very long product name',
    });
    const name = within(link).getByText(/Extra virgin/);

    expect(name.className).toContain('line-clamp-2');
    expect(row.querySelector('.truncate')).toBeNull();
    expect(within(row).getByText('Oils · 2 products · Kroger')).toBeTruthy();
    expect(within(row).getByText('$2.10/lb')).toBeTruthy();
  });

  it('shows the dotted leader from sm up only', () => {
    const row = renderRow();
    const leader = row.querySelector('.receipt-leader') as HTMLElement;

    expect(leader.getAttribute('aria-hidden')).toBe('true');
    expect(leader.className).toContain('hidden');
    expect(leader.className).toContain('sm:block');
  });

  it('stretches a real link over the row so the whole row opens the detail page', async () => {
    const user = userEvent.setup();
    const row = renderRow();
    const link = within(row).getByRole('link');

    // A real href keeps Ctrl-click, middle-click and "open in new tab".
    expect(link.getAttribute('href')).toBe('/items/olive-oil');
    expect(link.className).toContain('after:absolute');
    expect(link.className).toContain('after:inset-0');
    expect(link.className).toContain('focus-visible:outline-primary');
    expect(row.className).toContain('relative');

    await user.click(link);
    expect(
      screen.getByRole('heading', { name: 'Olive oil detail' }),
    ).toBeTruthy();
  });

  it('keeps the menu above the stretched link and out of navigation', async () => {
    const user = userEvent.setup();
    const onMenu = vi.fn();
    const row = renderRow({
      menu: (
        <button type="button" onClick={onMenu}>
          More actions
        </button>
      ),
    });
    const menuButton = within(row).getByRole('button', {
      name: 'More actions',
    });

    expect(menuButton.parentElement?.className).toContain('relative');

    await user.click(menuButton);
    expect(onMenu).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole('heading', { name: 'Olive oil detail' }),
    ).toBeNull();
  });

  it('does not navigate while disabled', async () => {
    const user = userEvent.setup();
    const row = renderRow({ disabled: true });
    const link = within(row).getByRole('link');

    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.getAttribute('tabindex')).toBe('-1');
    expect(row.className).not.toContain('hover:bg-butter/10');

    await user.click(link);
    expect(
      screen.queryByRole('heading', { name: 'Olive oil detail' }),
    ).toBeNull();
  });

  it('can stack the value under the name on phones', () => {
    const row = renderRow({ stackValueOnPhone: true });
    const value = within(row).getByText('$2.10/lb')
      .parentElement as HTMLElement;

    expect(value.className).toContain('text-left');
    expect(value.className).toContain('sm:text-right');
    expect(value.parentElement?.className).toContain('flex-col');
    expect(value.parentElement?.className).toContain('sm:flex-row');
  });

  it('keeps the value beside the name by default', () => {
    const row = renderRow();
    const value = within(row).getByText('$2.10/lb')
      .parentElement as HTMLElement;

    expect(value.className).toContain('text-right');
    expect(value.parentElement?.className).not.toContain('flex-col');
  });
});
