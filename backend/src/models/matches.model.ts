// Offers of help and the handovers that follow. Only the two people involved read these.
import type { Db, SqlParam, Tx } from '../db/types';
import type { ListingKind } from '../utils/validation';
import { APPROVED_CONDITION } from './visibility';

export type MatchStatus =
  | 'pending'
  | 'declined'
  | 'withdrawn'
  | 'matched'
  | 'in_progress'
  | 'awaiting_confirmation'
  | 'completed'
  | 'cancelled';

export const ACTIVE = "('matched', 'in_progress', 'awaiting_confirmation')";

export interface MatchRow {
  id: number;
  community_name: string;
  request_id: number;
  request_title: string;
  request_description: string;
  request_quantity: string | null;
  offer_id: number;
  offer_title: string;
  offer_description: string;
  offer_availability: string;
  offer_quantity_limit: string | null;
  requester_membership_id: number;
  helper_membership_id: number;
  requester_name: string;
  helper_name: string;
  status: MatchStatus;
  created_at: Date;
  decided_at: Date | null;
  started_at: Date | null;
  requester_confirmed_at: Date | null;
  helper_confirmed_at: Date | null;
  completed_at: Date | null;
  cancelled_at: Date | null;
  cancelled_by_membership_id: number | null;
  // 1 when the request and offer are both still approved and not withdrawn.
  still_available: number;
}

const FROM = `FROM assistance_matches x
  JOIN communities m ON m.id = x.community_id
  JOIN assistance_requests r ON r.id = x.request_id
  JOIN assistance_offers o ON o.id = x.offer_id
  JOIN community_members rm ON rm.id = r.owner_membership_id
  JOIN user_profiles rp ON rp.user_id = rm.user_id
  JOIN community_members hm ON hm.id = x.helper_membership_id
  JOIN user_profiles hp ON hp.user_id = hm.user_id`;

const SELECT = `SELECT x.id, m.name AS community_name, x.request_id, r.title AS request_title,
    r.description AS request_description, r.quantity AS request_quantity, x.offer_id,
    o.title AS offer_title, o.description AS offer_description, o.availability AS offer_availability,
    o.quantity_limit AS offer_quantity_limit, r.owner_membership_id AS requester_membership_id,
    x.helper_membership_id, rp.display_name AS requester_name, hp.display_name AS helper_name,
    x.status, x.created_at, x.decided_at, x.started_at, x.requester_confirmed_at,
    x.helper_confirmed_at, x.completed_at, x.cancelled_at, x.cancelled_by_membership_id,
    (r.${APPROVED_CONDITION} AND r.withdrawn_at IS NULL AND o.${APPROVED_CONDITION}
      AND o.withdrawn_at IS NULL) AS still_available
  ${FROM}`;

const marks = (values: unknown[]) => values.map(() => '?').join(', ');

export async function listMatches(db: Db, membershipIds: number[], page: { page: number; pageSize: number }) {
  const list = marks(membershipIds);
  const where = `WHERE (x.helper_membership_id IN (${list}) OR r.owner_membership_id IN (${list}))`;
  const params = [...membershipIds, ...membershipIds];
  // Both numbers were validated as whole numbers.
  const limit = Math.trunc(page.pageSize);
  const offset = Math.trunc((page.page - 1) * page.pageSize);
  const rows = await db.query<MatchRow>(
    `${SELECT} ${where} ORDER BY x.updated_at DESC, x.id DESC LIMIT ${limit} OFFSET ${offset}`,
    params
  );
  const counts = await db.query<{ total: number | string }>(`SELECT COUNT(*) AS total ${FROM} ${where}`, params);
  return { rows, total: Number(counts[0]?.total ?? 0) };
}

export async function findMatch(db: Db, id: number): Promise<MatchRow | undefined> {
  return (await db.query<MatchRow>(`${SELECT} WHERE x.id = ?`, [id]))[0];
}

export interface LockedListing {
  community_id: number;
  owner_membership_id: number | null;
  status?: string;
  available: number;
}

// Row locks serialize every change to one listing and its arrangements. Always lock the
// request before the offer.
export async function lockListing(tx: Tx, kind: ListingKind, id: number): Promise<LockedListing | undefined> {
  const table = kind === 'requests' ? 'assistance_requests' : 'assistance_offers';
  const status = kind === 'requests' ? 'status,' : '';
  const rows = await tx.query<LockedListing>(
    `SELECT community_id, owner_membership_id, ${status}
            (${APPROVED_CONDITION} AND withdrawn_at IS NULL) AS available
       FROM ${table} WHERE id = ? FOR UPDATE`,
    [id]
  );
  return rows[0];
}

export async function hasActiveMatch(tx: Tx, kind: ListingKind, listingId: number): Promise<boolean> {
  const column = kind === 'requests' ? 'request_id' : 'offer_id';
  const rows = await tx.query(
    `SELECT id FROM assistance_matches WHERE ${column} = ? AND status IN ${ACTIVE}`,
    [listingId]
  );
  return rows.length > 0;
}

export async function isActiveMember(tx: Tx, membershipId: number): Promise<boolean> {
  const rows = await tx.query(
    "SELECT id FROM community_members WHERE id = ? AND membership_status = 'active'",
    [membershipId]
  );
  return rows.length > 0;
}

export async function insertMatch(
  tx: Tx,
  match: { communityId: number; requestId: number; offerId: number; helperId: number; now: string }
): Promise<number> {
  const result = await tx.execute(
    `INSERT INTO assistance_matches (community_id, request_id, offer_id, helper_membership_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [match.communityId, match.requestId, match.offerId, match.helperId, match.now, match.now]
  );
  return result.insertId;
}

// Column names come only from this file and the service, never from a request.
export async function updateMatch(tx: Tx, id: number, changes: Record<string, SqlParam>): Promise<void> {
  const columns = Object.keys(changes);
  await tx.execute(
    `UPDATE assistance_matches SET ${columns.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
    [...columns.map((c) => changes[c]!), id]
  );
}

export async function setRequestStatus(tx: Tx, requestId: number, status: string): Promise<void> {
  await tx.execute('UPDATE assistance_requests SET status = ? WHERE id = ?', [status, requestId]);
}

export function eligibleOffers(db: Db, membershipId: number) {
  return db.query<{ id: number; title: string }>(
    `SELECT id, title FROM assistance_offers
      WHERE owner_membership_id = ? AND ${APPROVED_CONDITION} AND withdrawn_at IS NULL
      ORDER BY created_at DESC, id DESC`,
    [membershipId]
  );
}
