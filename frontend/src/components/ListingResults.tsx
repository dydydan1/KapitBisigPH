import type { ReactNode } from 'react';
import { EmptyState } from './EmptyState';
import { LoadingState } from './LoadingState';

interface ListingResultsProps<T extends { id: string }> {
  items: readonly T[];
  isLoading: boolean;
  loadingLabel: string;
  emptyTitle: string;
  emptyMessage: string;
  emptyAction?: ReactNode;
  renderItem: (item: T) => ReactNode;
}

// Chooses between the loading, empty and results views, so every discovery
// page behaves the same way. Cards sit in a one-column list on phones and a
// two-column grid from the small breakpoint up.
export function ListingResults<T extends { id: string }>({
  items,
  isLoading,
  loadingLabel,
  emptyTitle,
  emptyMessage,
  emptyAction,
  renderItem
}: ListingResultsProps<T>) {
  if (isLoading) {
    return <LoadingState label={loadingLabel} />;
  }

  if (items.length === 0) {
    return <EmptyState title={emptyTitle} message={emptyMessage} action={emptyAction} />;
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.id} className="flex">
          {renderItem(item)}
        </li>
      ))}
    </ul>
  );
}
