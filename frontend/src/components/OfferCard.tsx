import { OFFER_TYPES, labelFor } from '../types/listings';
import type { OfferListing } from '../types/api';
import { Badge } from './Badge';
import { ListingCard } from './ListingCard';

export function OfferCard({ offer }: { offer: OfferListing }) {
  return (
    <ListingCard
      to={`/offers/${offer.id}`}
      title={offer.title}
      description={offer.description}
      badges={
        <>
          <Badge tone="brand">{labelFor(OFFER_TYPES, offer.type)}</Badge>
          <Badge tone="neutral">{offer.category.label}</Badge>
        </>
      }
      meta={`${offer.community.name}, ${offer.community.city} · ${offer.availability}`}
    />
  );
}
