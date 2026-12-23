import type { AuthDb } from '../db/types';
import { countCommunity, findCommunity, listMembers, recentActivity } from '../models/dashboard.model';
import type { MemberFilters } from '../models/dashboard.model';
import { HttpError } from '../utils/httpError';

export async function getDashboard(db: AuthDb, communityId: number) {
  const [community, counts, activity] = await Promise.all([
    findCommunity(db, communityId),
    countCommunity(db, communityId),
    recentActivity(db, communityId)
  ]);
  if (!community) {
    throw new HttpError(404, 'not_found', 'This could not be found.');
  }
  return {
    community: { id: String(community.id), name: community.name, city: community.city, province: community.province },
    counts,
    activity: activity.map((event) => ({ type: event.type, title: event.title, at: event.at.toISOString() }))
  };
}

export async function getMembers(db: AuthDb, communityId: number, filters: MemberFilters) {
  const { rows, total } = await listMembers(db, communityId, filters);
  return {
    data: rows.map((row) => ({
      id: String(row.id),
      displayName: row.display_name,
      role: row.role,
      status: row.membership_status,
      joinedAt: row.joined_at.toISOString(),
      statusChangedAt: row.status_changed_at?.toISOString() ?? null
    })),
    page: { page: filters.page, pageSize: filters.pageSize, total }
  };
}
