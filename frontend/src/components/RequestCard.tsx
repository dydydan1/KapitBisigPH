import { SAMPLE_COMMUNITIES } from '../mocks/sampleCommunities';
import { CATEGORIES, labelFor } from '../types/listings';
import type { AssistanceRequest } from '../types/listings';
import { Badge } from './Badge';
import { ListingCard } from './ListingCard';
import { RequestStatusBadge } from './RequestStatusBadge';

export function RequestCard({ request }: { request: AssistanceRequest }) {
  const community = SAMPLE_COMMUNITIES.find((item) => item.id === request.communityId);
  return (
    <ListingCard
      to={`/requests/${request.id}`}
      title={request.title}
      description={request.description}
      badges={
        <>
          <RequestStatusBadge status={request.status} />
          <Badge tone="neutral">{labelFor(CATEGORIES, request.categoryId)}</Badge>
        </>
      }
      meta={community ? `${community.name}, ${community.city}` : 'Community not listed'}
    />
  );
}
