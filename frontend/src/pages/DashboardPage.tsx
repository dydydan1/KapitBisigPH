import { AsyncContent } from '../components/AsyncContent';
import { CoordinatorPage } from '../components/CoordinatorPage';
import { Activity, Metrics, useDashboard } from '../components/DashboardParts';
import type { Membership } from '../types/api';

export function DashboardPage() {
  return (
    <CoordinatorPage title="Dashboard">
      {(community) => <Overview key={community.communityId} community={community} />}
    </CoordinatorPage>
  );
}

function Overview({ community }: { community: Membership }) {
  const dashboard = useDashboard(community.communityId);
  const review = (kind: string) => `/moderation?community=${community.communityId}&kind=${kind}&state=pending`;

  return (
    <AsyncContent state={dashboard.state} onRetry={dashboard.reload} loadingLabel="Loading dashboard">
      {({ counts, activity }) => (
        <div className="space-y-6">
          <Metrics
            items={[
              { label: 'Requests to review', value: counts.pendingRequests, to: review('requests') },
              { label: 'Offers to review', value: counts.pendingOffers, to: review('offers') },
              {
                label: 'Active members',
                value: counts.members,
                to: `/coordinator/members?community=${community.communityId}`
              },
              { label: 'Active matches', value: counts.activeMatches },
              { label: 'Approved requests', value: counts.approvedRequests },
              { label: 'Approved offers', value: counts.approvedOffers },
              { label: 'Completed handovers', value: counts.completedHandovers }
            ]}
          />
          <Activity events={activity} />
        </div>
      )}
    </AsyncContent>
  );
}
