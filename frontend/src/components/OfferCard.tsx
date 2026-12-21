import { SAMPLE_COMMUNITIES } from '../mocks/sampleCommunities';
import { CATEGORIES, OFFER_TYPES, labelFor } from '../types/listings';
import type { AssistanceOffer } from '../types/listings';
import { Badge } from './Badge';
import { ListingCard } from './ListingCard';

export function OfferCard({ offer }: { offer: AssistanceOffer }) {
  const community = SAMPLE_COMMUNITIES.find((item) => item.id === offer.communityId);
  return (
    <ListingCard
      to={`/offers/${offer.id}`}
      title={offer.title}
      description={offer.description}
      badges={
        <>
          <Badge tone="brand">{labelFor(OFFER_TYPES, offer.type)}</Badge>
          <Badge tone="neutral">{labelFor(CATEGORIES, offer.categoryId)}</Badge>
        </>
      }
      meta={`${community ? `${community.name}, ${community.city}` : 'Community not listed'} · ${offer.availability}`}
    />
  );
}
