import { Link, useParams } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { DetailList } from '../components/DetailList';
import { DetailNotice } from '../components/DetailNotice';
import { ListingNotFound } from '../components/ListingNotFound';
import { RequestStatusBadge } from '../components/RequestStatusBadge';
import { SampleDataNotice } from '../components/SampleDataNotice';
import { SAMPLE_COMMUNITIES } from '../mocks/sampleCommunities';
import { SAMPLE_REQUESTS } from '../mocks/sampleRequests';
import { CATEGORIES, labelFor } from '../types/listings';

export function RequestDetailPage() {
  const { requestId } = useParams();
  const request = SAMPLE_REQUESTS.find((item) => item.id === requestId);

  if (!request) {
    return <ListingNotFound kind="request" />;
  }

  const community = SAMPLE_COMMUNITIES.find((item) => item.id === request.communityId);

  return (
    <article className="space-y-5">
      <Link to="/requests" className="text-sm font-medium text-brand-700 underline">
        Back to requests
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <RequestStatusBadge status={request.status} />
          <Badge tone="neutral">{labelFor(CATEGORIES, request.categoryId)}</Badge>
        </div>
        <h1 className="text-2xl font-bold text-brand-900">{request.title}</h1>
        <p className="max-w-prose text-lg text-ink">{request.description}</p>
      </header>

      <SampleDataNotice />

      <div className="rounded-lg border border-brand-100 bg-surface p-4">
        <h2 className="mb-3 text-lg font-semibold text-brand-900">Request details</h2>
        <DetailList
          items={[
            { label: 'Category', value: labelFor(CATEGORIES, request.categoryId) },
            ...(request.quantity ? [{ label: 'Quantity', value: request.quantity }] : []),
            {
              label: 'Community',
              value: community ? `${community.name}, ${community.city}` : 'Not listed'
            },
            {
              label: 'More details',
              value: (
                <ul className="list-disc space-y-1 pl-5">
                  {request.details.map((detail) => (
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
