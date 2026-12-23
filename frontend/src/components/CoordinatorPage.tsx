import type { ReactNode } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/authContext';
import type { Membership } from '../types/api';
import { FilterSelect } from './FilterSelect';
import { TabLinks } from './TabLinks';

const SECTIONS = [
  { path: '/coordinator', label: 'Dashboard' },
  { path: '/moderation', label: 'Review' },
  { path: '/coordinator/members', label: 'Members' },
  { path: '/invitations', label: 'Invitations' },
  { path: '/coordinator/community', label: 'Community' }
];

// The frame of every coordinator page. The chosen community travels in the address.
export function CoordinatorPage({ title, children }: { title: string; children: (community: Membership) => ReactNode }) {
  const { state } = useAuth();
  const { pathname } = useLocation();
  const [search, setSearch] = useSearchParams();
  const communities =
    state.phase === 'signedIn' ? state.session.memberships.filter((m) => m.role === 'coordinator') : [];
  const community = communities.find((c) => c.communityId === search.get('community')) ?? communities[0];
  if (!community) return null;
  const many = communities.length > 1;

  return (
    <section className="space-y-5">
      <TabLinks
        label="Coordinator"
        tabs={SECTIONS.map((section) => ({
          to: many ? `${section.path}?community=${community.communityId}` : section.path,
          label: section.label,
          active: pathname === section.path
        }))}
      />
      <h1 className="text-2xl font-bold text-brand-900">{title}</h1>
      {many ? (
        <div className="max-w-md">
          <FilterSelect
            label="Community"
            value={community.communityId}
            allLabel="Choose a community"
            options={communities.map((c) => ({ id: c.communityId, label: c.communityName }))}
            onChange={(value) => {
              if (value !== 'all') setSearch({ community: value });
            }}
          />
        </div>
      ) : (
        <p className="text-ink-muted">{community.communityName}</p>
      )}
      {children(community)}
    </section>
  );
}
