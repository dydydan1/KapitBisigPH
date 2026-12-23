// Notifications are written after the business change has committed, so a failure here
// never undoes it. Each one is derived from the saved records, so creating it again is safe:
// repairNotifications() runs at start-up and hourly and fills in anything that was missed.
import type { AuthDb } from '../db/types';
import {
  changedSince,
  countUnread,
  findMatchEvents,
  findPendingReview,
  insertNotification,
  listNotifications,
  markAllRead,
  markRead
} from '../models/notifications.model';
import type { MatchEventsRow, NewNotification, NotificationRow } from '../models/notifications.model';
import type { MembershipRow } from '../models/memberships.model';
import { HttpError } from '../utils/httpError';
import type { ListingKind } from '../utils/validation';
import { toSqlDateTime } from './tokens';

export const REPAIR_WINDOW_MS = 24 * 60 * 60_000;

// Fixed wording only: no names, titles or anything else a person typed.
const TEXT = {
  offer_received: ['New offer of help', 'Someone offered to help with your request.'],
  offer_accepted: ['Offer accepted', 'Your offer of help was accepted.'],
  offer_declined: ['Offer declined', 'Your offer of help was declined.'],
  match_cancelled: ['Arrangement cancelled', 'The other person cancelled an arrangement.'],
  handover_started: ['Handover started', 'The other person started the handover.'],
  handover_confirmed: ['Handover confirmed', 'The other person confirmed. Check whether you need to.'],
  match_completed: ['Arrangement completed', 'Both of you confirmed. The arrangement is complete.'],
  request_submitted: ['Request to review', 'A request is waiting for review.'],
  offer_submitted: ['Offer to review', 'An offer is waiting for review.']
} as const;
type Type = keyof typeof TEXT;

function matchEvents(id: number, row: MatchEventsRow): NewNotification[] {
  const events: NewNotification[] = [];
  const userOf = (membershipId: number) =>
    membershipId === row.requester_membership_id ? row.requester_user_id : row.helper_user_id;
  const other = (membershipId: number) =>
    membershipId === row.requester_membership_id ? row.helper_membership_id : row.requester_membership_id;
  const add = (type: Type, toMembership: number, at: Date, key: string = type) =>
    events.push({
      recipientUserId: userOf(toMembership),
      communityId: row.community_id,
      type,
      entityType: 'match',
      entityId: id,
      title: TEXT[type][0],
      message: TEXT[type][1],
      eventKey: `match:${id}:${key}`,
      createdAt: at
    });

  const requester = row.requester_membership_id;
  const helper = row.helper_membership_id;
  add('offer_received', requester, row.created_at);
  if (row.decided_at) {
    add(row.status === 'declined' ? 'offer_declined' : 'offer_accepted', helper, row.decided_at);
  }
  if (row.started_at && row.started_by_membership_id) {
    add('handover_started', other(row.started_by_membership_id), row.started_at);
  }
  // The confirmation that completes the arrangement is announced as the completion.
  for (const [side, at] of [
    [requester, row.requester_confirmed_at],
    [helper, row.helper_confirmed_at]
  ] as const) {
    if (at && side !== row.completed_by_membership_id) {
      add('handover_confirmed', other(side), at, `confirmed:${side}`);
    }
  }
  if (row.completed_at && row.completed_by_membership_id) {
    add('match_completed', other(row.completed_by_membership_id), row.completed_at);
  }
  if (row.cancelled_at && row.cancelled_by_membership_id) {
    add('match_cancelled', other(row.cancelled_by_membership_id), row.cancelled_at);
  }
  return events;
}

async function save(db: AuthDb, events: NewNotification[]): Promise<void> {
  for (const event of events) {
    await insertNotification(db, event, toSqlDateTime(event.createdAt.getTime()));
  }
}

async function createForMatch(db: AuthDb, id: number): Promise<void> {
  const row = await findMatchEvents(db, id);
  if (row) await save(db, matchEvents(id, row));
}

async function createForReview(db: AuthDb, kind: ListingKind, id: number): Promise<void> {
  const noun = kind === 'requests' ? 'request' : 'offer';
  const type: Type = `${noun}_submitted`;
  const rows = await findPendingReview(db, kind, id);
  await save(
    db,
    rows.map((row) => ({
      recipientUserId: row.user_id,
      communityId: row.community_id,
      type,
      entityType: noun,
      entityId: id,
      title: TEXT[type][0],
      message: TEXT[type][1],
      // An edited listing is a new submission.
      eventKey: `${noun}:${id}:review:${row.revision}`,
      createdAt: row.updated_at
    }))
  );
}

// The caller's action already succeeded, so report the failure and leave it to the repair.
async function quietly(work: Promise<void>, what: string): Promise<void> {
  try {
    await work;
  } catch (error) {
    console.error(`Notification not created for ${what}; the hourly repair will retry:`, error);
  }
}

export const notifyMatch = (db: AuthDb, id: number) => quietly(createForMatch(db, id), `match ${id}`);
export const notifyReview = (db: AuthDb, kind: ListingKind, id: number) =>
  quietly(createForReview(db, kind, id), `${kind} ${id}`);

export async function repairNotifications(db: AuthDb, now: number): Promise<void> {
  const since = toSqlDateTime(now - REPAIR_WINDOW_MS);
  for (const id of await changedSince(db, 'matches', since)) await notifyMatch(db, id);
  for (const kind of ['requests', 'offers'] as const) {
    for (const id of await changedSince(db, kind, since)) await notifyReview(db, kind, id);
  }
}

const toDto = (row: NotificationRow) => ({
  id: String(row.id),
  communityId: String(row.community_id),
  type: row.type,
  title: row.title,
  message: row.message,
  entityType: row.entity_type,
  entityId: String(row.entity_id),
  createdAt: row.created_at.toISOString(),
  readAt: row.read_at?.toISOString() ?? null
});

const communitiesOf = (memberships: MembershipRow[]) => memberships.map((m) => m.community_id);

export async function getNotifications(
  db: AuthDb,
  userId: number,
  memberships: MembershipRow[],
  query: { page: number; pageSize: number; unread: boolean }
) {
  const { rows, total } = memberships.length
    ? await listNotifications(db, userId, communitiesOf(memberships), query)
    : { rows: [], total: 0 };
  return { data: rows.map(toDto), page: { page: query.page, pageSize: query.pageSize, total } };
}

export async function getUnreadCount(db: AuthDb, userId: number, memberships: MembershipRow[]) {
  return { count: memberships.length ? await countUnread(db, userId, communitiesOf(memberships)) : 0 };
}

export async function readNotification(
  db: AuthDb,
  userId: number,
  memberships: MembershipRow[],
  id: number,
  now: number
): Promise<void> {
  if (!memberships.length || !(await markRead(db, userId, communitiesOf(memberships), id, toSqlDateTime(now)))) {
    throw new HttpError(404, 'not_found', 'This could not be found.');
  }
}

export async function readAllNotifications(db: AuthDb, userId: number, memberships: MembershipRow[], now: number) {
  if (memberships.length) await markAllRead(db, userId, communitiesOf(memberships), toSqlDateTime(now));
}
