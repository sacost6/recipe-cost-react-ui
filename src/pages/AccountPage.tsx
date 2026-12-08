import { useState } from 'react';
import type { SubmitEvent } from 'react';
import Button from '../components/Button';
import { useAuth } from '../features/users/AuthContext';

export default function AccountPage() {
  const { user, changePassword } = useAuth();
  const [isPasswordFormOpen, setIsPasswordFormOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const resetPasswordForm = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setFormError(null);
    setSuccessMessage(null);
  };

  const handlePasswordChange = async (
    event: SubmitEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (isSubmitting) return;

    setFormError(null);
    setSuccessMessage(null);

    if (newPassword !== confirmPassword) {
      setFormError('New passwords do not match.');
      return;
    }

    setIsSubmitting(true);

    try {
      await changePassword({ oldPassword, newPassword });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage('Your password has been changed.');
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to change password.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="w-full max-w-3xl space-y-6 py-6 sm:py-8">
      <header>
        <h1 className="mb-2 mt-0 font-serif text-3xl font-medium tracking-[-0.02em] text-text sm:text-4xl">
          Account
        </h1>
        <p className="text-muted">
          Sign-in details for your Recipe Cost account.
        </p>
      </header>

      <section
        aria-labelledby="account-details-heading"
        className="receipt-paper relative space-y-6 border-x border-t border-border bg-surface p-6 shadow-sm sm:p-8"
      >
        <h2
          id="account-details-heading"
          className="mb-0 mt-0 font-serif text-2xl font-medium text-text"
        >
          Sign-in details
        </h2>

        <div className="space-y-2">
          <label
            htmlFor="account-email"
            className="block text-sm font-semibold text-text"
          >
            Email address
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="account-email"
              type="email"
              value={user?.email ?? ''}
              readOnly
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text read-only:cursor-default"
            />
            <Button type="button" variant="secondary" disabled>
              Change email
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-dashed border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="mb-1 mt-0 text-sm font-semibold text-text">
              Password
            </h3>
            <p className="text-sm text-muted">
              Update your password using your current password.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            aria-expanded={isPasswordFormOpen}
            aria-controls="change-password-form"
            onClick={() => {
              if (isPasswordFormOpen) resetPasswordForm();
              setIsPasswordFormOpen(!isPasswordFormOpen);
            }}
          >
            {isPasswordFormOpen ? 'Cancel' : 'Change password'}
          </Button>
        </div>

        {isPasswordFormOpen && (
          <form
            id="change-password-form"
            onSubmit={handlePasswordChange}
            className="space-y-4 border-t border-dashed border-border pt-5"
          >
            <div>
              <label
                htmlFor="current-password"
                className="mb-1 block text-sm font-semibold text-text"
              >
                Current password
              </label>
              <input
                id="current-password"
                name="oldPassword"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={oldPassword}
                onChange={(event) => {
                  setOldPassword(event.target.value);
                  setFormError(null);
                  setSuccessMessage(null);
                }}
                disabled={isSubmitting}
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text"
              />
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="mb-1 block text-sm font-semibold text-text"
              >
                New password
              </label>
              <input
                id="new-password"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value);
                  setFormError(null);
                  setSuccessMessage(null);
                }}
                disabled={isSubmitting}
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="mb-1 block text-sm font-semibold text-text"
              >
                Confirm new password
              </label>
              <input
                id="confirm-new-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                maxLength={128}
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setFormError(null);
                  setSuccessMessage(null);
                }}
                disabled={isSubmitting}
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text"
              />
            </div>

            {formError && (
              <p role="alert" className="text-sm text-red-700">
                {formError}
              </p>
            )}
            {successMessage && (
              <p role="status" className="text-sm text-olive">
                {successMessage}
              </p>
            )}

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Changing password...' : 'Update password'}
            </Button>
          </form>
        )}
      </section>
    </main>
  );
}
