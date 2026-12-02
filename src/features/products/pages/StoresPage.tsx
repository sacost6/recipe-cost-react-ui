export default function StoresPage() {
  return (
    <main className="w-full min-w-0 space-y-6 py-6">
      <header>
        <h1 className="text-3xl font-semibold text-text">Store locations</h1>
        <p className="text-sm text-muted">
          Manage locations once and reuse them when recording product prices.
        </p>
      </header>

      <section
        aria-labelledby="stores-placeholder-heading"
        className="rounded-xl border border-border bg-surface p-6"
      >
        <h2 id="stores-placeholder-heading" className="text-lg font-semibold">
          Store management coming soon
        </h2>
        <p className="mt-2 text-sm text-muted">
          This page will let you search for Kroger-family locations and manage
          the stores used for product pricing.
        </p>
      </section>
    </main>
  );
}
