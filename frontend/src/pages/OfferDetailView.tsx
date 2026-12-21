import { Link } from 'react-router-dom';
import type { AsyncState } from '../hooks/useApiResource';
import { Badge } from '../components/Badge';
import { DetailList } from '../components/DetailList';
import { DetailNotice } from '../components/DetailNotice';
import { ListingNotFound } from '../components/ListingNotFound';
import { LoadingState } from '../components/LoadingState';
import { SampleDataNotice } from '../components/SampleDataNotice';
import type { OfferListing } from '../types/api';
import { OFFER_TYPES, labelFor } from '../types/listings';

interface OfferDetailViewProps {
  state: AsyncState<OfferListing>;
}

export function OfferDetailView({ state }: OfferDetailViewProps) {
  if (state.phase === 'loading') {
    return <LoadingState label="Loading offer" />;
  }

  if (state.phase === 'error') {
    if (state.status === 404) {
      return <ListingNotFound kind="offer" />;
    }
    return (
      <div role="alert" className="space-y-3">
        <p className="text-danger">{state.message}</p>
        <Link to="/offers" className="font-medium text-brand-700 underline">
          Back to offers
        </Link>
      </div>
    );
  }

  const offer = state.data;
  return (
    <article className="space-y-5">
      <Link to="/offers" className="text-sm font-medium text-brand-700 underline">
        Back to offers
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge tone="brand">{labelFor(OFFER_TYPES, offer.type)}</Badge>
          <Badge tone="neutral">{offer.category.label}</Badge>
        </div>
        <h1 className="text-2xl font-bold text-brand-900">{offer.title}</h1>
        <p className="max-w-prose text-lg text-ink">{offer.description}</p>
      </header>

      <SampleDataNotice />

      <div className="rounded-lg border border-brand-100 bg-surface p-4">
        <h2 className="mb-3 text-lg font-semibold text-brand-900">Offer details</h2>
        <DetailList
          items={[
            { label: 'Type of offer', value: labelFor(OFFER_TYPES, offer.type) },
            { label: 'Category', value: offer.category.label },
            { label: 'Community', value: `${offer.community.name}, ${offer.community.city}` },
            { label: 'Availability', value: offer.availability },
            ...(offer.quantityLimit ? [{ label: 'Limit', value: offer.quantityLimit }] : []),
            ...(offer.details ? [{ label: 'More details', value: offer.details }] : [])
          ]}
        />
      </div>

      <DetailNotice />
    </article>
  );
}
