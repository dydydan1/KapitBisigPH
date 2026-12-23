import { AsyncContent } from '../components/AsyncContent';
import { CoordinatorPage } from '../components/CoordinatorPage';
import { Metrics, useDashboard } from '../components/DashboardParts';
import { DetailList } from '../components/DetailList';

export function CommunityPage() {
  return (
    <CoordinatorPage title="Community">
      {(community) => <Details key={community.communityId} communityId={community.communityId} />}
    </CoordinatorPage>
  );
}

function Details({ communityId }: { communityId: string }) {
  const dashboard = useDashboard(communityId);
  return (
    <AsyncContent state={dashboard.state} onRetry={dashboard.reload} loadingLabel="Loading community">
      {({ community, counts }) => (
        <div className="space-y-6">
          <div className="rounded-lg border border-brand-100 bg-surface p-4">
            <DetailList
              items={[
                { label: 'Name', value: community.name },
                { label: 'City', value: community.city },
                { label: 'Province', value: community.province },
                { label: 'Active members', value: String(counts.members) },
                { label: 'Of them coordinators', value: String(counts.coordinators) }
              ]}
            />
          </div>
          <h2 className="text-lg font-semibold text-brand-900">Assistance activity</h2>
          <Metrics
            items={[
              { label: 'Approved requests', value: counts.approvedRequests },
              { label: 'Approved offers', value: counts.approvedOffers },
              { label: 'Active matches', value: counts.activeMatches },
              { label: 'Completed handovers', value: counts.completedHandovers }
            ]}
          />
        </div>
      )}
    </AsyncContent>
  );
}
