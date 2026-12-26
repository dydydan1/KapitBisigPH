import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AsyncContent } from '../components/AsyncContent';
import { Avatar, memberPhoto } from '../components/Avatar';
import { MatchBadge } from '../components/MatchBadge';
import { Pagination } from '../components/Pagination';
import { useApiResource } from '../hooks/useApiResource';
import { getJson } from '../services/apiClient';
import type { ListResponse, Match } from '../types/api';

export function MatchesPage() {
  const [page, setPage] = useState(1);
  const list = useApiResource(
    (signal) => getJson<ListResponse<Match>>(`/matches?page=${page}`, signal),
    String(page)
  );

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold text-brand-900">Arrangements</h1>
      <p className="max-w-prose text-ink-muted">Offers on your requests, and offers you made to help others.</p>
      <AsyncContent state={list.state} onRetry={list.reload} loadingLabel="Loading arrangements">
        {({ data, page: pageInfo }) =>
          data.length === 0 ? (
            <p className="text-ink-muted">
              Nothing yet. Find a{' '}
              <Link to="/requests" className="font-medium text-brand-700 underline">
                request to help with
              </Link>
              .
            </p>
          ) : (
            <>
              <ul className="divide-y divide-brand-100 rounded-lg border border-brand-100 bg-surface">
                {data.map((match) => (
                  <li key={match.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <Avatar
                      name={match.side === 'requester' ? match.helperName : match.requesterName}
                      src={memberPhoto(match.side === 'requester' ? match.helperId : match.requesterId)}
                    />
                    <div className="min-w-0 flex-1">
                      <Link to={`/matches/${match.id}`} className="break-words font-medium text-brand-700 underline">
                        {match.request.title}
                      </Link>
                      <p className="text-sm text-ink-muted">
                        {match.side === 'requester'
                          ? `${match.helperName} offered to help you`
                          : `You offered to help ${match.requesterName}`}
                      </p>
                    </div>
                    <MatchBadge status={match.status} />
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
