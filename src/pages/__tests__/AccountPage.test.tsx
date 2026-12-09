// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../../features/users/AuthContext';
import type {
  AuthContexType,
  UpdateProfileInput,
  User,
} from '../../features/users/types';
import AccountPage from '../AccountPage';

afterEach(cleanup);

const alice: User = {
  userId: '1',
  email: 'alice@example.com',
  firstName: 'Alice',
  lastName: 'Smith',
  username: 'alice_s',
  defaultStoreLocationId: null,
};

// Holds the user in state like AuthProvider, so a save re-renders the page
// with the server's response.
function Harness({
  initialUser,
  updateProfile,
}: {
  initialUser: User | null;
  updateProfile: (input: UpdateProfileInput) => Promise<User>;
}) {
  const [user, setUser] = useState(initialUser);
  const value: AuthContexType = {
    user,
    isLoading: false,
    error: null,
    refreshUser: vi.fn(),
    setDefaultStoreLocation: vi.fn(),
    updateProfile: async (input) => setUser(await updateProfile(input)),
    login: vi.fn(),
    register: vi.fn(),
    changePassword: vi.fn(),
    logout: vi.fn(),
  } as AuthContexType;
  return (
    <AuthContext.Provider value={value}>
      <AccountPage />
    </AuthContext.Provider>
  );
}

const fields = () => ({
  firstName: screen.getByLabelText('First name') as HTMLInputElement,
  lastName: screen.getByLabelText(/^Last name/) as HTMLInputElement,
  username: screen.getByLabelText('Username') as HTMLInputElement,
});

describe('AccountPage profile details', () => {
  it('prefills the signed-in user, saves trimmed values, and shows the saved result', async () => {
    const user = userEvent.setup();
    const updateProfile = vi.fn(async (input: UpdateProfileInput) => ({
      ...alice,
      ...input,
    }));
    render(<Harness initialUser={alice} updateProfile={updateProfile} />);

    const { firstName, lastName, username } = fields();
    expect(firstName.value).toBe('Alice');
    expect(lastName.value).toBe('Smith');
    expect(username.value).toBe('alice_s');

    await user.clear(firstName);
    await user.type(firstName, '  Alicia  ');
    await user.clear(lastName);
    await user.type(lastName, 'Jones');
    await user.clear(username);
    await user.type(username, 'AJones');
    expect(username.value).toBe('ajones');

    await user.click(screen.getByRole('button', { name: 'Save details' }));

    expect(updateProfile).toHaveBeenCalledExactlyOnceWith({
      firstName: 'Alicia',
      lastName: 'Jones',
      username: 'ajones',
    });
    expect(await screen.findByRole('status')).toHaveProperty(
      'textContent',
      'Your account details have been updated.',
    );
    expect(fields().firstName.value).toBe('Alicia');
  });

  it('shows a server error and keeps what the user typed', async () => {
    const user = userEvent.setup();
    const updateProfile = vi
      .fn()
      .mockRejectedValue(new Error('Username has already been taken.'));
    render(<Harness initialUser={alice} updateProfile={updateProfile} />);

    await user.clear(fields().username);
    await user.type(fields().username, 'bob');
    await user.click(screen.getByRole('button', { name: 'Save details' }));

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Username has already been taken.',
    );
    expect(fields().username.value).toBe('bob');
    expect(
      screen.getByRole('button', { name: 'Save details' }),
    ).not.toHaveProperty('disabled', true);
  });

  it('fills the form once the user loads after the page mounts', async () => {
    const page = (user: User | null) => (
      <AuthContext.Provider value={{ user } as unknown as AuthContexType}>
        <AccountPage />
      </AuthContext.Provider>
    );
    const { rerender } = render(page(null));
    expect(fields().firstName.value).toBe('');

    rerender(page(alice));

    await waitFor(() => expect(fields().firstName.value).toBe('Alice'));
    expect(fields().lastName.value).toBe('Smith');
    expect(fields().username.value).toBe('alice_s');
  });
});
