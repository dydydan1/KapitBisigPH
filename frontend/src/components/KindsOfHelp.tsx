import type { AsyncState } from '../hooks/useApiResource';
import type { ApiCategory } from '../types/api';
import { OFFER_TYPES } from '../types/listings';
import { Button } from './Button';
import { LoadingState } from './LoadingState';

interface KindsOfHelpProps {
  categories: AsyncState<ApiCategory[]>;
  onRetry?: () => void;
}

function CategoryList({ categories, onRetry }: KindsOfHelpProps) {
  if (categories.phase === 'loading') {
    return <LoadingState label="Loading kinds of help" />;
  }
  if (categories.phase === 'error') {
    return (
      <div role="alert" className="space-y-2">
        <p className="text-ink-muted">The kinds of help could not be loaded right now.</p>
        {onRetry ? <Button onClick={onRetry}>Try again</Button> : null}
      </div>
    );
  }
  if (categories.data.length === 0) {
    return <p className="text-ink-muted">No kinds of help are listed yet.</p>;
  }
  return (
    <ul className="list-disc space-y-1 pl-5 text-ink-muted">
      {categories.data.map((category) => (
        <li key={category.id}>{category.label}</li>
      ))}
    </ul>
  );
}

// The landing page's "Kinds of help": categories come from the API, offer types are fixed.
export function KindsOfHelp({ categories, onRetry }: KindsOfHelpProps) {
  return (
    <section aria-labelledby="kinds-of-help" className="space-y-4">
      <h2 id="kinds-of-help" className="text-2xl font-bold text-brand-900">
        Kinds of help
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-brand-100 bg-surface p-4">
          <h3 className="mb-2 font-semibold text-brand-900">What people ask for</h3>
          <CategoryList categories={categories} onRetry={onRetry} />
        </div>
        <div className="rounded-lg border border-brand-100 bg-surface p-4">
          <h3 className="mb-2 font-semibold text-brand-900">What people can offer</h3>
          <ul className="list-disc space-y-1 pl-5 text-ink-muted">
            {OFFER_TYPES.map((type) => (
              <li key={type.id}>{type.label}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
