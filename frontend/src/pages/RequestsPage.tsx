import { useState } from 'react';
import { Button } from '../components/Button';
import { FilterSelect } from '../components/FilterSelect';
import { ListingResults } from '../components/ListingResults';
import { RequestCard } from '../components/RequestCard';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { SearchField } from '../components/SearchField';
import { DEFAULT_REQUEST_FILTERS, filterRequests } from '../lib/filterListings';
import type { RequestFilters } from '../lib/filterListings';
import { SAMPLE_COMMUNITY_OPTIONS } from '../mocks/sampleCommunities';
import { SAMPLE_REQUESTS } from '../mocks/sampleRequests';
import { CATEGORIES, REQUEST_STATUSES } from '../types/listings';

export function RequestsPage() {
  const [filters, setFilters] = useState<RequestFilters>(DEFAULT_REQUEST_FILTERS);
  const results = filterRequests(SAMPLE_REQUESTS, filters);

  // Writing a typed value into one field: the select components hand back plain strings.
  const update = <K extends keyof RequestFilters>(key: K, value: string) =>
    setFilters((current) => ({ ...current, [key]: value }) as RequestFilters);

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
            onChange={(value) => update('query', value)}
          />
        </div>
        <FilterSelect
          label="Category"
          value={filters.categoryId}
          options={CATEGORIES}
          allLabel="All categories"
          onChange={(value) => update('categoryId', value)}
        />
        <FilterSelect
          label="Community"
          value={filters.communityId}
          options={SAMPLE_COMMUNITY_OPTIONS}
          allLabel="All communities"
          onChange={(value) => update('communityId', value)}
        />
        <FilterSelect
          label="Status"
          value={filters.status}
          options={REQUEST_STATUSES}
          allLabel="All statuses"
          onChange={(value) => update('status', value)}
        />
      </form>

      <p aria-live="polite" className="text-sm text-ink-muted">
        Showing {results.length} of {SAMPLE_REQUESTS.length} requests
      </p>

      {/* Sample data is local, so it never loads. The loading state is wired up for real data. */}
      <ListingResults
        items={results}
        isLoading={false}
        loadingLabel="Loading requests"
        emptyTitle="No requests match your search"
        emptyMessage="Try a different word, or clear the filters to see every request."
        emptyAction={<Button onClick={() => setFilters(DEFAULT_REQUEST_FILTERS)}>Clear filters</Button>}
        renderItem={(request) => <RequestCard request={request} />}
      />
    </section>
  );
}
