// Read-only queries behind the coordinator pages. Every one is limited to one community.
import type { Db, SqlParam } from '../db/types';
import { escapeLike } from './likeEscape';
import { ACTIVE } from './matches.model';

export interface CommunityCounts {
  members: number;
  coordinators: number;
  pendingRequests: number;
  pendingOffers: number;
  approvedRequests: number;
  approvedOffers: number;
  activeMatches: number;
  completedHandovers: number;
}

const ACTIVE_MEMBER = "community_members WHERE community_id = ? AND membership_status = 'active'";
const listings = (table: string, state: string) =>
  `${table} WHERE community_id = ? AND review_state = '${state}' AND withdrawn_at IS NULL`;

const COUNTED: Record<keyof CommunityCounts, string> = {
  members: ACTIVE_MEMBER,
  coordinators: `${ACTIVE_MEMBER} AND role = 'coordinator'`,
  pendingRequests: listings('assistance_requests', 'pending_review'),
  pendingOffers: listings('assistance_offers', 'pending_review'),
  approvedRequests: listings('assistance_requests', 'approved'),
  approvedOffers: listings('assistance_offers', 'approved'),
  activeMatches: `assistance_matches WHERE community_id = ? AND status IN ${ACTIVE}`,
  completedHandovers: "assistance_matches WHERE community_id = ? AND status = 'completed'"
};

// One round trip for all the numbers.
export async function countCommunity(db: Db, communityId: number): Promise<CommunityCounts> {
  const names = Object.keys(COUNTED) as (keyof CommunityCounts)[];
  const sql = names.map((name) => `(SELECT COUNT(*) FROM ${COUNTED[name]}) AS ${name}`).join(', ');
  const [row] = await db.query<Record<string, number | string>>(
    `SELECT ${sql}`,
    names.map(() => communityId)
  );
  return Object.fromEntries(names.map((name) => [name, Number(row?.[name] ?? 0)])) as unknown as CommunityCounts;
}

export async function findCommunity(db: Db, id: number) {
  const rows = await db.query<{ id: number; name: string; city: string; province: string }>(
    'SELECT id, name, city, province FROM communities WHERE id = ?',
    [id]
  );
  return rows[0];
}

const submitted = (table: string, type: string) =>
  `SELECT '${type}' AS type, title, created_at AS at FROM ${table}
    WHERE community_id = ? AND owner_membership_id IS NOT NULL`;
const reviewed = (table: string, noun: string) =>
  `SELECT CONCAT('${noun}_', review_state), title, reviewed_at FROM ${table}
    WHERE community_id = ? AND reviewed_at IS NOT NULL`;
const matchStep = (type: string, column: string, extra = '') =>
  `SELECT '${type}', r.title, x.${column} FROM assistance_matches x
     JOIN assistance_requests r ON r.id = x.request_id
    WHERE x.community_id = ? AND x.${column} IS NOT NULL${extra}`;
const invitationStep = (type: string, column: string) =>
  `SELECT '${type}', NULL, ${column} FROM invitations WHERE community_id = ? AND ${column} IS NOT NULL`;

// Built from the timestamps the records already hold. It is not an audit log: an edit clears
// an earlier review, and nothing records who did what.
const ACTIVITY = [
  submitted('assistance_requests', 'request_submitted'),
  submitted('assistance_offers', 'offer_submitted'),
  reviewed('assistance_requests', 'request'),
  reviewed('assistance_offers', 'offer'),
  matchStep('match_offered', 'created_at'),
  matchStep('match_accepted', 'decided_at', " AND x.status <> 'declined'"),
  matchStep('match_declined', 'decided_at', " AND x.status = 'declined'"),
  matchStep('handover_started', 'started_at'),
  matchStep('match_completed', 'completed_at'),
  matchStep('match_cancelled', 'cancelled_at'),
  invitationStep('invitation_created', 'created_at'),
  invitationStep('invitation_used', 'used_at'),
  invitationStep('invitation_revoked', 'revoked_at')
];

// shortcut: sorts every past event of the community, index or limit each branch once that is slow.
export function recentActivity(db: Db, communityId: number) {
  return db.query<{ type: string; title: string | null; at: Date }>(
    `${ACTIVITY.join(' UNION ALL ')} ORDER BY at DESC LIMIT 20`,
    ACTIVITY.map(() => communityId)
  );
}

export interface MemberFilters {
  search?: string;
  role?: 'member' | 'coordinator';
  status?: 'active' | 'revoked';
  page: number;
  pageSize: number;
}

// Display name, role and status only: nothing from the account itself.
export async function listMembers(db: Db, communityId: number, filters: MemberFilters) {
  const conditions = ['c.community_id = ?'];
  const params: SqlParam[] = [communityId];
  if (filters.role) {
    conditions.push('c.role = ?');
    params.push(filters.role);
  }
  if (filters.status) {
    conditions.push('c.membership_status = ?');
    params.push(filters.status);
  }
  if (filters.search) {
    conditions.push("p.display_name LIKE ? ESCAPE '!'");
    params.push(`%${escapeLike(filters.search)}%`);
  }
  const from = `FROM community_members c JOIN user_profiles p ON p.user_id = c.user_id
    WHERE ${conditions.join(' AND ')}`;
  // Both numbers were validated as whole numbers.
  const limit = Math.trunc(filters.pageSize);
  const offset = Math.trunc((filters.page - 1) * filters.pageSize);
  const rows = await db.query<{
    id: number;
    display_name: string;
    role: string;
    membership_status: string;
    joined_at: Date;
    status_changed_at: Date | null;
  }>(
    `SELECT c.id, p.display_name, c.role, c.membership_status, c.joined_at, c.status_changed_at
       ${from} ORDER BY p.display_name, c.id LIMIT ${limit} OFFSET ${offset}`,
    params
  );
  const counts = await db.query<{ total: number | string }>(`SELECT COUNT(*) AS total ${from}`, params);
  return { rows, total: Number(counts[0]?.total ?? 0) };
}
