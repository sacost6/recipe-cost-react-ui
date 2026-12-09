// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../AuthContext';
import type { AuthContexType } from '../types';
import RegisterPage from '../pages/RegistrationPage';

afterEach(cleanup);

const renderPage = (register: AuthContexType['register']) =>
  render(
    <MemoryRouter>
      <AuthContext.Provider
        value={
          {
            user: null,
            isLoading: false,
            error: null,
            register,
          } as unknown as AuthContexType
        }
      >
        <RegisterPage />
      </AuthContext.Provider>
    </MemoryRouter>,
  );

describe('RegisterPage', () => {
  it('registers with first name, last name and username alongside the credentials', async () => {
    const user = userEvent.setup();
    const register = vi.fn().mockResolvedValue(undefined);
    renderPage(register);

    await user.type(screen.getByLabelText('First name'), ' Alice ');
    await user.type(screen.getByLabelText(/^Last name/), ' Smith ');
    await user.type(screen.getByLabelText('Username'), 'Alice_S');
    expect((screen.getByLabelText('Username') as HTMLInputElement).value).toBe(
      'alice_s',
    );
    await user.type(screen.getByLabelText('Email'), 'alice@example.com');
    await user.type(screen.getByLabelText('Password'), 'long enough password');
    await user.type(
      screen.getByLabelText('Confirm password'),
      'long enough password',
    );
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(register).toHaveBeenCalledExactlyOnceWith({
      firstName: 'Alice',
      lastName: 'Smith',
      username: 'alice_s',
      email: 'alice@example.com',
      password: 'long enough password',
    });
  });

  it('requires first name, username, email and password but not last name', async () => {
    const user = userEvent.setup();
    const register = vi.fn();
    renderPage(register);

    for (const label of ['First name', 'Username', 'Email', 'Password']) {
      expect(screen.getByLabelText(label)).toHaveProperty('required', true);
    }
    expect(screen.getByLabelText(/^Last name/)).toHaveProperty(
      'required',
      false,
    );
    await user.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(register).not.toHaveBeenCalled();
  });

  it('registers without a last name', async () => {
    const user = userEvent.setup();
    const register = vi.fn().mockResolvedValue(undefined);
    renderPage(register);

    await user.type(screen.getByLabelText('First name'), 'Alice');
    await user.type(screen.getByLabelText('Username'), 'alice_s');
    await user.type(screen.getByLabelText('Email'), 'alice@example.com');
    await user.type(screen.getByLabelText('Password'), 'long enough password');
    await user.type(
      screen.getByLabelText('Confirm password'),
      'long enough password',
    );
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(register).toHaveBeenCalledExactlyOnceWith({
      firstName: 'Alice',
      lastName: '',
      username: 'alice_s',
      email: 'alice@example.com',
      password: 'long enough password',
    });
  });

  it('rejects a whitespace-only first name without calling the server', async () => {
    const user = userEvent.setup();
    const register = vi.fn();
    renderPage(register);

    await user.type(screen.getByLabelText('First name'), '   ');
    await user.type(screen.getByLabelText('Username'), 'alice_s');
    await user.type(screen.getByLabelText('Email'), 'alice@example.com');
    await user.type(screen.getByLabelText('Password'), 'long enough password');
    await user.type(
      screen.getByLabelText('Confirm password'),
      'long enough password',
    );
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(register).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'First name, username, and email are required.',
    );
  });

  it('shows a duplicate-username error from the server', async () => {
    const user = userEvent.setup();
    const register = vi
      .fn()
      .mockRejectedValue(new Error('Username has already been taken.'));
    renderPage(register);

    await user.type(screen.getByLabelText('First name'), 'Alice');
    await user.type(screen.getByLabelText(/^Last name/), 'Smith');
    await user.type(screen.getByLabelText('Username'), 'taken');
    await user.type(screen.getByLabelText('Email'), 'alice@example.com');
    await user.type(screen.getByLabelText('Password'), 'long enough password');
    await user.type(
      screen.getByLabelText('Confirm password'),
      'long enough password',
    );
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Username has already been taken.',
    );
  });
});
