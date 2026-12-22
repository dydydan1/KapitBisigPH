import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSend } from '../auth/useSend';
import { AsyncContent } from '../components/AsyncContent';
import { Button } from '../components/Button';
import { ButtonLink } from '../components/ButtonLink';
import { Pagination } from '../components/Pagination';
import { ReviewBadge } from '../components/ReviewBadge';
import { TabLinks } from '../components/TabLinks';
import { useApiResource } from '../hooks/useApiResource';
import { getJson } from '../services/apiClient';
import { describeFormError } from '../services/formErrors';
import type { ListingKind, ListResponse, MemberListing } from '../types/api';

export function MyListingsPage({ kind }: { kind: ListingKind }) {
  const noun = kind === 'requests' ? 'request' : 'offer';
  const [page, setPage] = useState(1);
  // The id being confirmed, so one click cannot withdraw anything.
  const [confirming, setConfirming] = useState<string>();
  const [error, setError] = useState<string>();
  const send = useSend();
  const list = useApiResource(
    (signal) => getJson<ListResponse<MemberListing>>(`/my/${kind}?page=${page}`, signal),
    `${kind}:${page}`
  );

  const withdraw = async (id: string) => {
    setError(undefined);
    try {
      await send(`/my/${kind}/${id}/withdraw`);
    } catch (failure) {
      setError(describeFormError(failure));
    }
    setConfirming(undefined);
    list.reload();
  };

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold text-brand-900">My assistance {kind}</h1>
      <TabLinks
        label="My listings"
        tabs={[
          { to: '/my/requests', label: 'My requests', active: kind === 'requests' },
          { to: '/my/offers', label: 'My offers', active: kind === 'offers' }
        ]}
      />
      <ButtonLink to={`/my/${kind}/new`}>Create {noun}</ButtonLink>
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      <AsyncContent state={list.state} onRetry={list.reload} loadingLabel={`Loading your ${kind}`}>
        {({ data, page: pageInfo }) =>
          data.length === 0 ? (
            <p className="text-ink-muted">You have no {kind} yet.</p>
          ) : (
            <>
              <ul className="space-y-3">
                {data.map((item) => (
                  <li key={item.id} className="space-y-2 rounded-lg border border-brand-100 bg-surface p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="break-words text-lg font-semibold text-brand-900">{item.title}</h2>
                      <ReviewBadge listing={item} />
                    </div>
                    <p className="text-sm text-ink-muted">
                      {item.categoryName}, {item.communityName}
                    </p>
                    {item.withdrawn ? null : (
                      <div className="flex flex-wrap items-center gap-3">
                        <Link to={`/my/${kind}/${item.id}/edit`} className="font-medium text-brand-700 underline">
                          Edit
                        </Link>
                        {confirming === item.id ? (
                          <>
                            <span className="text-sm">Withdraw it for good?</span>
                            <Button variant="primary" onClick={() => void withdraw(item.id)}>
                              Yes, withdraw
                            </Button>
                            <Button onClick={() => setConfirming(undefined)}>Keep it</Button>
                          </>
                        ) : (
                          <Button onClick={() => setConfirming(item.id)}>Withdraw</Button>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <Pagination pageInfo={pageInfo} onPageChange={setPage} />
            </>
          )
        }
      </AsyncContent>
    </section>
  );
}
