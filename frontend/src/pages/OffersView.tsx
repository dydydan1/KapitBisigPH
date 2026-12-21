import type { AsyncState } from '../hooks/useApiResource';
import { AsyncContent } from '../components/AsyncContent';
import { Button } from '../components/Button';
import { FilterSelect } from '../components/FilterSelect';
import { ListingResults } from '../components/ListingResults';
import { OfferCard } from '../components/OfferCard';
import { Pagination } from '../components/Pagination';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { SearchField } from '../components/SearchField';
import type { ApiCategory, ApiCommunity, ListResponse, OfferListing } from '../types/api';
import { OFFER_TYPES } from '../types/listings';
import { categoryOptions, communityOptions } from './filters';
import type { DiscoveryFilters } from './filters';

export interface OffersViewProps {
  filters: DiscoveryFilters;
  categories: AsyncState<ApiCategory[]>;
  communities: AsyncState<ApiCommunity[]>;
  result: AsyncState<ListResponse<OfferListing>>;
  onFilterChange: (key: keyof DiscoveryFilters, value: string) => void;
  onPageChange: (page: number) => void;
  onClear: () => void;
  onRetry: () => void;
}

// The offers page without any data fetching, so it can be shown in any state.
export function OffersView({
  filters,
  categories,
  communities,
  result,
  onFilterChange,
  onPageChange,
  onClear,
  onRetry
}: OffersViewProps) {
  return (
    <section className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-brand-900">Offers of help</h1>
        <p className="max-w-prose text-ink-muted">
          See what neighbors can give: goods, skills, services, or volunteer time.
        </p>
      </header>

      <SampleDataNotice />

      <form
        role="search"
        aria-label="Search and filter offers"
        onSubmit={(event) => event.preventDefault()}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="sm:col-span-2 lg:col-span-4">
          <SearchField
            label="Search offers"
            value={filters.query}
            placeholder="For example: groceries, tutoring, repairs"
            onChange={(value) => onFilterChange('query', value)}
          />
        </div>
        <FilterSelect
          label="Type of offer"
          value={filters.kind}
          options={OFFER_TYPES}
          allLabel="All types"
          onChange={(value) => onFilterChange('kind', value)}
        />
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
      </form>

      <AsyncContent state={result} loadingLabel="Loading offers" onRetry={onRetry}>
        {(response) => (
          <div className="space-y-4">
            <p aria-live="polite" className="text-sm text-ink-muted">
              {`Showing ${response.data.length} of ${response.page.total} offers`}
            </p>
            <ListingResults
              items={response.data}
              isLoading={false}
              loadingLabel="Loading offers"
              emptyTitle="No offers match your search"
              emptyMessage="Try a different word, or clear the filters to see every offer."
              emptyAction={<Button onClick={onClear}>Clear filters</Button>}
              renderItem={(offer) => <OfferCard offer={offer} />}
            />
            <Pagination pageInfo={response.page} onPageChange={onPageChange} />
          </div>
        )}
      </AsyncContent>
    </section>
  );
}
