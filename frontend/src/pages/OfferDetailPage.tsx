import { Link, useParams } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { DetailList } from '../components/DetailList';
import { DetailNotice } from '../components/DetailNotice';
import { ListingNotFound } from '../components/ListingNotFound';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { SAMPLE_COMMUNITIES } from '../mocks/sampleCommunities';
import { SAMPLE_OFFERS } from '../mocks/sampleOffers';
import { CATEGORIES, OFFER_TYPES, labelFor } from '../types/listings';

export function OfferDetailPage() {
  const { offerId } = useParams();
  const offer = SAMPLE_OFFERS.find((item) => item.id === offerId);

  if (!offer) {
    return <ListingNotFound kind="offer" />;
  }

  const community = SAMPLE_COMMUNITIES.find((item) => item.id === offer.communityId);

  return (
    <article className="space-y-5">
      <Link to="/offers" className="text-sm font-medium text-brand-700 underline">
        Back to offers
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge tone="brand">{labelFor(OFFER_TYPES, offer.type)}</Badge>
          <Badge tone="neutral">{labelFor(CATEGORIES, offer.categoryId)}</Badge>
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
            { label: 'Category', value: labelFor(CATEGORIES, offer.categoryId) },
            {
              label: 'Community',
              value: community ? `${community.name}, ${community.city}` : 'Not listed'
            },
            { label: 'Availability', value: offer.availability },
            ...(offer.quantityLimit ? [{ label: 'Limit', value: offer.quantityLimit }] : []),
            {
              label: 'More details',
              value: (
                <ul className="list-disc space-y-1 pl-5">
                  {offer.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              )
            }
          ]}
        />
      </div>

      <DetailNotice />
    </article>
  );
}
