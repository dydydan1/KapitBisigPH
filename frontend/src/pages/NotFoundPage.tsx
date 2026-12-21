import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold text-brand-900">Page not found</h1>
      <p className="text-ink-muted">The page you are looking for does not exist.</p>
      <Link to="/" className="font-medium text-brand-700 underline">
        Go back to the home page
      </Link>
    </section>
  );
}
