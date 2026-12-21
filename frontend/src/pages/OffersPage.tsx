import { useState } from 'react';
import { Button } from '../components/Button';
import { FilterSelect } from '../components/FilterSelect';
import { ListingResults } from '../components/ListingResults';
import { OfferCard } from '../components/OfferCard';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { SearchField } from '../components/SearchField';
import { DEFAULT_OFFER_FILTERS, filterOffers } from '../lib/filterListings';
import type { OfferFilters } from '../lib/filterListings';
import { SAMPLE_COMMUNITY_OPTIONS } from '../mocks/sampleCommunities';
import { SAMPLE_OFFERS } from '../mocks/sampleOffers';
import { CATEGORIES, OFFER_TYPES } from '../types/listings';

export function OffersPage() {
  const [filters, setFilters] = useState<OfferFilters>(DEFAULT_OFFER_FILTERS);
  const results = filterOffers(SAMPLE_OFFERS, filters);

  const update = <K extends keyof OfferFilters>(key: K, value: string) =>
    setFilters((current) => ({ ...current, [key]: value }) as OfferFilters);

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
            onChange={(value) => update('query', value)}
          />
        </div>
        <FilterSelect
          label="Type of offer"
          value={filters.type}
          options={OFFER_TYPES}
          allLabel="All types"
          onChange={(value) => update('type', value)}
        />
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
      </form>

      <p aria-live="polite" className="text-sm text-ink-muted">
        Showing {results.length} of {SAMPLE_OFFERS.length} offers
      </p>

      {/* Sample data is local, so it never loads. The loading state is wired up for real data. */}
      <ListingResults
        items={results}
        isLoading={false}
        loadingLabel="Loading offers"
        emptyTitle="No offers match your search"
        emptyMessage="Try a different word, or clear the filters to see every offer."
        emptyAction={<Button onClick={() => setFilters(DEFAULT_OFFER_FILTERS)}>Clear filters</Button>}
        renderItem={(offer) => <OfferCard offer={offer} />}
      />
    </section>
  );
}
