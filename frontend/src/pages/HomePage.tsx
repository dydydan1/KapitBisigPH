import { ApiStatus } from '../components/ApiStatus';

export function HomePage() {
  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold text-brand-900">Kapit-Bisig PH</h1>
      <p className="max-w-prose text-lg text-ink-muted">
        A place for neighbors to ask for help, offer help, and coordinate non-emergency assistance
        in their community.
      </p>
      <div className="rounded-lg border border-brand-100 bg-surface p-4">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-muted">
          Service status
        </h2>
        <ApiStatus />
      </div>
    </section>
  );
}
