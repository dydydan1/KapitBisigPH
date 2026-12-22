import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/authContext';
import { AsyncContent } from '../components/AsyncContent';
import { FilterSelect } from '../components/FilterSelect';
import { Pagination } from '../components/Pagination';
import { ReviewBadge } from '../components/ReviewBadge';
import { TabLinks } from '../components/TabLinks';
import { useApiResource } from '../hooks/useApiResource';
import { getJson } from '../services/apiClient';
import type { ListResponse, Membership, ReviewListing } from '../types/api';

const TABS = [
  { kind: 'requests', state: 'pending', label: 'Pending requests' },
  { kind: 'offers', state: 'pending', label: 'Pending offers' },
  { kind: 'requests', state: 'reviewed', label: 'Reviewed requests' },
  { kind: 'offers', state: 'reviewed', label: 'Reviewed offers' }
] as const;

export function ModerationPage() {
  const { state } = useAuth();
  const [search, setSearch] = useSearchParams();
  const communities =
    state.phase === 'signedIn' ? state.session.memberships.filter((m) => m.role === 'coordinator') : [];
  const community = communities.find((c) => c.communityId === search.get('community')) ?? communities[0];
  const tab =
    TABS.find((t) => t.kind === search.get('kind') && t.state === search.get('state')) ?? TABS[0];
  if (!community) return null;
  const link = (kind: string, queue: string, communityId: string) =>
    `/moderation?community=${communityId}&kind=${kind}&state=${queue}`;

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold text-brand-900">Review submissions</h1>
      {communities.length > 1 ? (
        <div className="max-w-md">
          <FilterSelect
            label="Community"
            value={community.communityId}
            allLabel="Choose a community"
            options={communities.map((c) => ({ id: c.communityId, label: c.communityName }))}
            onChange={(value) => {
              if (value !== 'all') setSearch({ community: value, kind: tab.kind, state: tab.state });
            }}
          />
        </div>
      ) : (
        <p className="text-ink-muted">{community.communityName}</p>
      )}
      <TabLinks
        label="Review queues"
        tabs={TABS.map((t) => ({
          to: link(t.kind, t.state, community.communityId),
          label: t.label,
          active: t === tab
        }))}
      />
      <Queue key={`${community.communityId}:${tab.label}`} community={community} tab={tab} />
    </section>
  );
}

function Queue({ community, tab }: { community: Membership; tab: (typeof TABS)[number] }) {
  const [page, setPage] = useState(1);
  const base = `/communities/${community.communityId}/moderation/${tab.kind}`;
  const list = useApiResource(
    (signal) => getJson<ListResponse<ReviewListing>>(`${base}?state=${tab.state}&page=${page}`, signal),
    `${base}:${tab.state}:${page}`
  );

  return (
    <AsyncContent state={list.state} onRetry={list.reload} loadingLabel="Loading submissions">
      {({ data, page: pageInfo }) =>
        data.length === 0 ? (
          <p className="text-ink-muted">
            {tab.state === 'pending' ? 'Nothing is waiting for review.' : 'Nothing has been reviewed yet.'}
          </p>
        ) : (
          <>
            <ul className="divide-y divide-brand-100 rounded-lg border border-brand-100 bg-surface">
              {data.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <Link
                      to={`/moderation/${community.communityId}/${tab.kind}/${item.id}`}
                      className="break-words font-medium text-brand-700 underline"
                    >
                      {item.title}
                    </Link>
                    <p className="text-sm text-ink-muted">
                      {item.submittedBy ?? 'No recorded owner'}
                      {item.isOwn ? ' (you)' : ''}, {item.categoryName}
                    </p>
                  </div>
                  <ReviewBadge listing={item} />
                </li>
              ))}
            </ul>
            <Pagination pageInfo={pageInfo} onPageChange={setPage} />
          </>
        )
      }
    </AsyncContent>
  );
}
