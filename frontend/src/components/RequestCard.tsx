import type { RequestListing } from '../types/api';
import { Badge } from './Badge';
import { ListingCard } from './ListingCard';
import { RequestStatusBadge } from './RequestStatusBadge';

export function RequestCard({ request }: { request: RequestListing }) {
  return (
    <ListingCard
      to={`/requests/${request.id}`}
      title={request.title}
      description={request.description}
      badges={
        <>
          <RequestStatusBadge status={request.status} />
          <Badge tone="neutral">{request.category.label}</Badge>
        </>
      }
      meta={`${request.community.name}, ${request.community.city}`}
    />
  );
}
