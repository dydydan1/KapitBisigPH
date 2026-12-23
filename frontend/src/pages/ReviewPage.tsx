import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSend } from '../auth/useSend';
import { AsyncContent } from '../components/AsyncContent';
import { Button } from '../components/Button';
import { DetailList } from '../components/DetailList';
import { ReviewBadge } from '../components/ReviewBadge';
import { useApiResource } from '../hooks/useApiResource';
import { getJson } from '../services/apiClient';
import { describeFormError } from '../services/formErrors';
import type { DataResponse, ReviewListing } from '../types/api';
import { labelFor, OFFER_TYPES } from '../types/listings';

export function ReviewPage() {
  const { communityId = '', kind = '', listingId = '' } = useParams();
  const path = `/communities/${encodeURIComponent(communityId)}/moderation/${kind === 'offers' ? 'offers' : 'requests'}/${encodeURIComponent(listingId)}`;
  const back = `/moderation?community=${encodeURIComponent(communityId)}&kind=${kind === 'offers' ? 'offers' : 'requests'}&state=pending`;
  const listing = useApiResource((signal) => getJson<DataResponse<ReviewListing>>(path, signal), path);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<'approve' | 'reject'>();
  const send = useSend();
  const navigate = useNavigate();

  const decide = async (decision: 'approve' | 'reject', revision: number) => {
    setError(undefined);
    setBusy(true);
    try {
      await send(`${path}/${decision}`, { revision });
      navigate(back);
    } catch (failure) {
      setError(describeFormError(failure));
      listing.reload();
    }
    setAsking(undefined);
    setBusy(false);
  };

  return (
    <section className="space-y-5">
      <Link to={back} className="text-sm font-medium text-brand-700 underline">
        Back to review
      </Link>
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      <AsyncContent state={listing.state} onRetry={listing.reload} loadingLabel="Loading submission">
        {({ data }) => (
          <article className="space-y-4">
            <ReviewBadge listing={data} />
            <h1 className="break-words text-2xl font-bold text-brand-900">{data.title}</h1>
            <p className="max-w-prose whitespace-pre-line break-words text-lg">{data.description}</p>
            <div className="rounded-lg border border-brand-100 bg-surface p-4">
              <DetailList
                items={[
                  { label: 'Submitted by', value: data.submittedBy ?? 'No recorded owner' },
                  { label: 'Community', value: data.communityName },
                  { label: 'Category', value: data.categoryName },
                  ...(data.offerType ? [{ label: 'Type of offer', value: labelFor(OFFER_TYPES, data.offerType) }] : []),
                  ...(data.quantity ? [{ label: 'Quantity', value: data.quantity }] : []),
                  ...(data.availability ? [{ label: 'Availability', value: data.availability }] : []),
                  ...(data.quantityLimit ? [{ label: 'Limit', value: data.quantityLimit }] : []),
                  ...(data.details ? [{ label: 'More details', value: data.details }] : [])
                ]}
              />
            </div>
            {data.reviewState !== 'pending_review' || data.withdrawn ? null : data.isOwn ? (
              <p role="note" className="text-ink-muted">
                This is your own submission, so another coordinator has to review it.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                {asking ? (
                  <>
                    <p>{asking === 'approve' ? 'Approve it and make it public?' : 'Reject this submission?'}</p>
                    <Button variant="primary" disabled={busy} onClick={() => void decide(asking, data.revision)}>
                      Yes, {asking}
                    </Button>
                    <Button onClick={() => setAsking(undefined)}>Go back</Button>
                  </>
                ) : (
                  <>
                    <Button variant="primary" onClick={() => setAsking('approve')}>
                      Approve
                    </Button>
                    <Button onClick={() => setAsking('reject')}>Reject</Button>
                  </>
                )}
              </div>
            )}
          </article>
        )}
      </AsyncContent>
    </section>
  );
}
