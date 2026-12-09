import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Button from '../../../components/Button';
import { useAuth } from '../AuthContext';

export default function RegisterPage() {
  const { user, isLoading, register } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading || isSubmitting) return;

    setFormError(null);

    if (!firstName.trim() || !username.trim() || !email.trim()) {
      setFormError('First name, username, and email are required.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);

    try {
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
      });
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to register.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isLoading && user) {
    return <Navigate to="/ingredients" replace />;
  }

  return (
    <main className="mx-auto w-full max-w-md p-6">
      <h1 className="mb-6 text-3xl font-semibold">Register</h1>
      <form
        onSubmit={handleSubmit}
        className="receipt-paper relative space-y-4 border-x border-t border-border bg-surface p-6 shadow-sm sm:p-8"
      >
        <div>
          <label htmlFor="firstName" className="block mb-1">
            First name
          </label>
          <input
            id="firstName"
            name="firstName"
            type="text"
            autoComplete="given-name"
            required
            maxLength={100}
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-input-border bg-background p-2"
          />
        </div>

        <div>
          <label htmlFor="lastName" className="block mb-1">
            Last name <span className="text-muted">(optional)</span>
          </label>
          <input
            id="lastName"
            name="lastName"
            type="text"
            autoComplete="family-name"
            maxLength={100}
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-input-border bg-background p-2"
          />
        </div>

        <div>
          <label htmlFor="username" className="block mb-1">
            Username
          </label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            required
            minLength={3}
            maxLength={30}
            pattern="[A-Za-z0-9_]+"
            value={username}
            onChange={(event) => setUsername(event.target.value.toLowerCase())}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-input-border bg-background p-2"
          />
          <p className="mt-2! text-xs text-muted">
            Use 3–30 letters, numbers, or underscores.
          </p>
        </div>

        <div>
          <label htmlFor="email" className="block mb-1">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-input-border bg-background p-2"
          />
        </div>

        <div>
          <label htmlFor="password" className="block mb-1">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={64}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-input-border bg-background p-2"
          />
          <p className="mt-2! text-xs text-muted">
            Use 12–64 characters; 16 or more is recommended. Spaces and symbols
            are allowed.
          </p>
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block mb-1">
            Confirm password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            maxLength={64}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            disabled={isSubmitting}
            className="w-full rounded-lg border border-input-border bg-background p-2"
          />
        </div>

        {formError && (
          <p role="alert" className="text-red-700">
            {formError}
          </p>
        )}

        <Button type="submit" disabled={isLoading || isSubmitting}>
          {isSubmitting ? 'Creating account...' : 'Create Account'}
        </Button>
      </form>

      <div className="mt-8 text-center text-sm text-muted">
        Already registered?{' '}
        <Link
          to="/login"
          className="font-semibold text-primary underline hover:text-primary-hover"
        >
          Log in here.
        </Link>
      </div>
    </main>
  );
}
