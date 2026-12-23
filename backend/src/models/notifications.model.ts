// In-app notifications, and the facts about matches and listings they are derived from.
import type { Db, SqlParam, Tx } from '../db/types';
import type { ListingKind } from '../utils/validation';

export type EntityType = 'match' | 'request' | 'offer';

export interface NewNotification {
  recipientUserId: number;
  communityId: number;
  type: string;
  entityType: EntityType;
  entityId: number;
  title: string;
  message: string;
  eventKey: string;
  createdAt: Date;
}

export interface NotificationRow {
  id: number;
  community_id: number;
  type: string;
  entity_type: EntityType;
  entity_id: number;
  title: string;
  message: string;
  created_at: Date;
  read_at: Date | null;
}

export interface MatchEventsRow {
  community_id: number;
  status: string;
  requester_membership_id: number;
  helper_membership_id: number;
  requester_user_id: number;
  helper_user_id: number;
  created_at: Date;
  decided_at: Date | null;
  started_at: Date | null;
  started_by_membership_id: number | null;
  requester_confirmed_at: Date | null;
  helper_confirmed_at: Date | null;
  completed_at: Date | null;
  completed_by_membership_id: number | null;
  cancelled_at: Date | null;
  cancelled_by_membership_id: number | null;
}

export async function findMatchEvents(db: Db, id: number): Promise<MatchEventsRow | undefined> {
  const rows = await db.query<MatchEventsRow>(
    `SELECT x.community_id, x.status, r.owner_membership_id AS requester_membership_id,
            x.helper_membership_id, rm.user_id AS requester_user_id, hm.user_id AS helper_user_id,
            x.created_at, x.decided_at, x.started_at, x.started_by_membership_id,
            x.requester_confirmed_at, x.helper_confirmed_at, x.completed_at,
            x.completed_by_membership_id, x.cancelled_at, x.cancelled_by_membership_id
       FROM assistance_matches x
       JOIN assistance_requests r ON r.id = x.request_id
       JOIN community_members rm ON rm.id = r.owner_membership_id
       JOIN community_members hm ON hm.id = x.helper_membership_id
      WHERE x.id = ?`,
    [id]
  );
  return rows[0];
}

// A listing still waiting for review, with its community's coordinators other than its owner.
export function findPendingReview(db: Db, kind: ListingKind, id: number) {
  const table = kind === 'requests' ? 'assistance_requests' : 'assistance_offers';
  return db.query<{ community_id: number; revision: number; updated_at: Date; user_id: number }>(
    `SELECT l.community_id, l.revision, l.updated_at, c.user_id
       FROM ${table} l
       JOIN community_members o ON o.id = l.owner_membership_id
       JOIN community_members c ON c.community_id = l.community_id AND c.role = 'coordinator'
        AND c.membership_status = 'active' AND c.user_id <> o.user_id
      WHERE l.id = ? AND l.review_state = 'pending_review' AND l.withdrawn_at IS NULL`,
    [id]
  );
}

export async function changedSince(db: Db, table: 'matches' | 'requests' | 'offers', since: string) {
  const sql = {
    matches: 'SELECT id FROM assistance_matches WHERE updated_at >= ?',
    requests: "SELECT id FROM assistance_requests WHERE review_state = 'pending_review' AND updated_at >= ?",
    offers: "SELECT id FROM assistance_offers WHERE review_state = 'pending_review' AND updated_at >= ?"
  }[table];
  return (await db.query<{ id: number }>(sql, [since])).map((row) => row.id);
}

// Returns false when this recipient already has the event.
export async function insertNotification(tx: Tx, n: NewNotification, createdAt: string): Promise<boolean> {
  try {
    await tx.execute(
      `INSERT INTO notifications
         (recipient_user_id, community_id, type, entity_type, entity_id, title, message, event_key, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [n.recipientUserId, n.communityId, n.type, n.entityType, n.entityId, n.title, n.message, n.eventKey, createdAt]
    );
    return true;
  } catch (error) {
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') return false;
    throw error;
  }
}

// Every read and change is limited to the recipient and the communities they still belong to.
const own = (userId: number, communityIds: number[]) => ({
  sql: `recipient_user_id = ? AND community_id IN (${communityIds.map(() => '?').join(', ')})`,
  params: [userId, ...communityIds] as SqlParam[]
});

export async function listNotifications(
  db: Db,
  userId: number,
  communityIds: number[],
  { page, pageSize, unread }: { page: number; pageSize: number; unread: boolean }
) {
  const scope = own(userId, communityIds);
  const where = `${scope.sql}${unread ? ' AND read_at IS NULL' : ''}`;
  // Both numbers were validated as whole numbers.
  const limit = Math.trunc(pageSize);
  const offset = Math.trunc((page - 1) * pageSize);
  const rows = await db.query<NotificationRow>(
    `SELECT id, community_id, type, entity_type, entity_id, title, message, created_at, read_at
       FROM notifications WHERE ${where} ORDER BY created_at DESC, id DESC LIMIT ${limit} OFFSET ${offset}`,
    scope.params
  );
  const counts = await db.query<{ total: number | string }>(
    `SELECT COUNT(*) AS total FROM notifications WHERE ${where}`,
    scope.params
  );
  return { rows, total: Number(counts[0]?.total ?? 0) };
}

export async function countUnread(db: Db, userId: number, communityIds: number[]): Promise<number> {
  const scope = own(userId, communityIds);
  const rows = await db.query<{ total: number | string }>(
    `SELECT COUNT(*) AS total FROM notifications WHERE ${scope.sql} AND read_at IS NULL`,
    scope.params
  );
  return Number(rows[0]?.total ?? 0);
}

// True when the notification is theirs, whether or not it was already read.
export async function markRead(db: Tx, userId: number, communityIds: number[], id: number, now: string) {
  const scope = own(userId, communityIds);
  const found = await db.query(`SELECT id FROM notifications WHERE id = ? AND ${scope.sql}`, [id, ...scope.params]);
  if (found.length === 0) return false;
  await db.execute('UPDATE notifications SET read_at = ? WHERE id = ? AND read_at IS NULL', [now, id]);
  return true;
}

export async function markAllRead(db: Tx, userId: number, communityIds: number[], now: string): Promise<void> {
  const scope = own(userId, communityIds);
  await db.execute(`UPDATE notifications SET read_at = ? WHERE ${scope.sql} AND read_at IS NULL`, [
    now,
    ...scope.params
  ]);
}
