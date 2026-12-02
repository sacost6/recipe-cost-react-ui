import Button from '../components/Button';
import { useAuth } from '../features/users/AuthContext';

const disabledActionClass =
  'shrink-0 disabled:cursor-not-allowed disabled:border-border disabled:bg-background disabled:text-muted disabled:opacity-100 opacity-100';

export default function AccountPage() {
  const { user } = useAuth();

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
            <Button
              type="button"
              variant="secondary"
              disabled
              className={disabledActionClass}
              title="Changing your email is not available yet"
            >
              Change email
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-dashed border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="mb-1 mt-0 text-sm font-semibold text-text">
              Password
            </h3>
            <p className="text-sm text-muted">Hidden for security.</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            disabled
            className={disabledActionClass}
            title="Changing your password is not available yet"
          >
            Change password
          </Button>
        </div>
      </section>
    </main>
  );
}
