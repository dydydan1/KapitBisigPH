import { useState } from 'react';
import { AsyncContent } from '../components/AsyncContent';
import { Avatar, memberPhoto } from '../components/Avatar';
import { Badge } from '../components/Badge';
import { CoordinatorPage } from '../components/CoordinatorPage';
import { FilterSelect } from '../components/FilterSelect';
import { Pagination } from '../components/Pagination';
import { SearchField } from '../components/SearchField';
import { useApiResource } from '../hooks/useApiResource';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { getJson } from '../services/apiClient';
import type { CommunityMember, ListResponse } from '../types/api';

const ROLES = [
  { id: 'member', label: 'Member' },
  { id: 'coordinator', label: 'Coordinator' }
];
const STATUSES = [
  { id: 'active', label: 'Active' },
  { id: 'revoked', label: 'Removed' }
];

export function MembersPage() {
  return (
    <CoordinatorPage title="Members">
      {(community) => <Directory key={community.communityId} communityId={community.communityId} />}
    </CoordinatorPage>
  );
}

function Directory({ communityId }: { communityId: string }) {
  const [filters, setFilters] = useState({ search: '', role: 'all', status: 'all', page: 1 });
  // A new filter starts from the first page.
  const filter = (change: Partial<typeof filters>) => setFilters((now) => ({ ...now, page: 1, ...change }));
  const q = useDebouncedValue(filters.search.trim());
  const query = new URLSearchParams({
    page: String(filters.page),
    ...(q && { q }),
    ...(filters.role !== 'all' && { role: filters.role }),
    ...(filters.status !== 'all' && { status: filters.status })
  });
  const list = useApiResource(
    (signal) => getJson<ListResponse<CommunityMember>>(`/communities/${communityId}/members?${query}`, signal),
    query.toString()
  );

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <SearchField label="Search by name" value={filters.search} onChange={(search) => filter({ search })} />
        <FilterSelect
          label="Role"
          value={filters.role}
          allLabel="All roles"
          options={ROLES}
          onChange={(role) => filter({ role })}
        />
        <FilterSelect
          label="Membership status"
          value={filters.status}
          allLabel="All statuses"
          options={STATUSES}
          onChange={(status) => filter({ status })}
        />
      </div>
      <AsyncContent state={list.state} onRetry={list.reload} loadingLabel="Loading members">
        {({ data, page }) =>
          data.length === 0 ? (
            <p className="text-ink-muted">No members match.</p>
          ) : (
            <>
              <ul className="divide-y divide-brand-100 rounded-lg border border-brand-100 bg-surface">
                {data.map((member) => (
                  <li key={member.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <Avatar name={member.displayName} src={memberPhoto(member.id)} />
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-medium">{member.displayName}</p>
                      <p className="text-sm text-ink-muted">
                        Joined {new Date(member.joinedAt).toLocaleDateString('en-PH', { dateStyle: 'medium' })}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Badge tone={member.role === 'coordinator' ? 'brand' : 'neutral'}>
                        {member.role === 'coordinator' ? 'Coordinator' : 'Member'}
                      </Badge>
                      <Badge tone={member.status === 'active' ? 'success' : 'neutral'}>
                        {member.status === 'active' ? 'Active' : 'Removed'}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
              <Pagination pageInfo={page} onPageChange={(next) => filter({ page: next })} />
            </>
          )
        }
      </AsyncContent>
    </>
  );
}
