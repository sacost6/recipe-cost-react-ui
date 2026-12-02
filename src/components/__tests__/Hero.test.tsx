// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Home from '../../pages/Home';

vi.mock('../../features/users/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}));

describe('Hero cost demo', () => {
  it('updates the pasta price and counts the serving cost up and back down', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Pasta example price $2.10. Change to $3.00.',
      }),
    );

    expect(
      screen.getByRole('button', {
        name: 'Pasta example price $3.00. Change to $2.10.',
      }),
    ).toBeTruthy();
    expect(screen.getByText(/Cost per serving: \$1\.89\./)).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText('$1.89', { selector: 'p' })).toBeTruthy();
    });

    await user.click(
      screen.getByRole('button', {
        name: 'Pasta example price $3.00. Change to $2.10.',
      }),
    );

    expect(screen.getByText(/Cost per serving: \$1\.66\./)).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText('$1.66', { selector: 'p' })).toBeTruthy();
    });
  });
});
