import { Link } from 'react-router-dom';
import type { AsyncState } from '../hooks/useApiResource';
import { Badge } from '../components/Badge';
import { DetailList } from '../components/DetailList';
import { HelpAction } from '../components/HelpAction';
import { ListingNotFound } from '../components/ListingNotFound';
import { LoadingState } from '../components/LoadingState';
import { RequestStatusBadge } from '../components/RequestStatusBadge';
import { SampleDataNotice } from '../components/SampleDataNotice';
import type { RequestListing } from '../types/api';

interface RequestDetailViewProps {
  state: AsyncState<RequestListing>;
}

export function RequestDetailView({ state }: RequestDetailViewProps) {
  if (state.phase === 'loading') {
    return <LoadingState label="Loading request" />;
  }

  if (state.phase === 'error') {
    if (state.status === 404) {
      return <ListingNotFound kind="request" />;
    }
    return (
      <div role="alert" className="space-y-3">
        <p className="text-danger">{state.message}</p>
        <Link to="/requests" className="font-medium text-brand-700 underline">
          Back to requests
        </Link>
      </div>
    );
  }

  const request = state.data;
  return (
    <article className="space-y-5">
      <Link to="/requests" className="text-sm font-medium text-brand-700 underline">
        Back to requests
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <RequestStatusBadge status={request.status} />
          <Badge tone="neutral">{request.category.label}</Badge>
        </div>
        <h1 className="text-2xl font-bold text-brand-900">{request.title}</h1>
        <p className="max-w-prose text-lg text-ink">{request.description}</p>
      </header>

      <SampleDataNotice />

      <div className="rounded-lg border border-brand-100 bg-surface p-4">
        <h2 className="mb-3 text-lg font-semibold text-brand-900">Request details</h2>
        <DetailList
          items={[
            { label: 'Category', value: request.category.label },
            ...(request.quantity ? [{ label: 'Quantity', value: request.quantity }] : []),
            { label: 'Community', value: `${request.community.name}, ${request.community.city}` },
            ...(request.details ? [{ label: 'More details', value: request.details }] : [])
          ]}
        />
      </div>

      <HelpAction requestId={request.id} status={request.status} />
    </article>
  );
}
