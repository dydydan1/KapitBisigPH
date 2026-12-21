import type { AsyncState } from '../hooks/useApiResource';
import { AsyncContent } from '../components/AsyncContent';
import { Button } from '../components/Button';
import { FilterSelect } from '../components/FilterSelect';
import { ListingResults } from '../components/ListingResults';
import { Pagination } from '../components/Pagination';
import { RequestCard } from '../components/RequestCard';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { SearchField } from '../components/SearchField';
import type { ApiCategory, ApiCommunity, ListResponse, RequestListing } from '../types/api';
import { REQUEST_STATUSES } from '../types/listings';
import { categoryOptions, communityOptions } from './filters';
import type { DiscoveryFilters } from './filters';

export interface RequestsViewProps {
  filters: DiscoveryFilters;
  categories: AsyncState<ApiCategory[]>;
  communities: AsyncState<ApiCommunity[]>;
  result: AsyncState<ListResponse<RequestListing>>;
  onFilterChange: (key: keyof DiscoveryFilters, value: string) => void;
  onPageChange: (page: number) => void;
  onClear: () => void;
  onRetry: () => void;
}

// The requests page without any data fetching, so it can be shown in any state.
export function RequestsView({
  filters,
  categories,
  communities,
  result,
  onFilterChange,
  onPageChange,
  onClear,
  onRetry
}: RequestsViewProps) {
  return (
    <section className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-brand-900">Requests for help</h1>
        <p className="max-w-prose text-ink-muted">
          Browse what neighbors in the community need. Locations are shown by barangay only.
        </p>
      </header>

      <SampleDataNotice />

      <form
        role="search"
        aria-label="Search and filter requests"
        onSubmit={(event) => event.preventDefault()}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="sm:col-span-2 lg:col-span-4">
          <SearchField
            label="Search requests"
            value={filters.query}
            placeholder="For example: rice, tutoring, blankets"
            onChange={(value) => onFilterChange('query', value)}
          />
        </div>
        <FilterSelect
          label="Category"
          value={filters.categoryId}
          options={categoryOptions(categories)}
          allLabel="All categories"
          onChange={(value) => onFilterChange('categoryId', value)}
        />
        <FilterSelect
          label="Community"
          value={filters.communityId}
          options={communityOptions(communities)}
          allLabel="All communities"
          onChange={(value) => onFilterChange('communityId', value)}
        />
        <FilterSelect
          label="Status"
          value={filters.kind}
          options={REQUEST_STATUSES}
          allLabel="All statuses"
          onChange={(value) => onFilterChange('kind', value)}
        />
      </form>

      <AsyncContent state={result} loadingLabel="Loading requests" onRetry={onRetry}>
        {(response) => (
          <div className="space-y-4">
            <p aria-live="polite" className="text-sm text-ink-muted">
              {`Showing ${response.data.length} of ${response.page.total} requests`}
            </p>
            <ListingResults
              items={response.data}
              isLoading={false}
              loadingLabel="Loading requests"
              emptyTitle="No requests match your search"
              emptyMessage="Try a different word, or clear the filters to see every request."
              emptyAction={<Button onClick={onClear}>Clear filters</Button>}
              renderItem={(request) => <RequestCard request={request} />}
            />
            <Pagination pageInfo={response.page} onPageChange={onPageChange} />
          </div>
        )}
      </AsyncContent>
    </section>
  );
}
