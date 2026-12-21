import { useState } from 'react';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useCategories, useCommunities, useRequests } from '../hooks/useListings';
import { DEFAULT_FILTERS } from './filters';
import type { DiscoveryFilters } from './filters';
import { RequestsView } from './RequestsView';

export function RequestsPage() {
  const [filters, setFilters] = useState<DiscoveryFilters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const searchText = useDebouncedValue(filters.query);

  const categories = useCategories();
  const communities = useCommunities();
  const requests = useRequests({
    query: searchText,
    categoryId: filters.categoryId,
    communityId: filters.communityId,
    kind: filters.kind,
    page
  });

  // Any change to the search or filters starts again from the first page.
  const changeFilter = (key: keyof DiscoveryFilters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };

  return (
    <RequestsView
      filters={filters}
      categories={categories.state}
      communities={communities.state}
      result={requests.state}
      onFilterChange={changeFilter}
      onPageChange={setPage}
      onClear={() => {
        setFilters(DEFAULT_FILTERS);
        setPage(1);
      }}
      onRetry={requests.reload}
    />
  );
}
