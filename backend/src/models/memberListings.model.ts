// Listings as their owner and the community's coordinators see them: every review state.
// Public pages never use this file. They go through listingQueries.ts and visibility.ts.
import type { Db, SqlParam, Tx } from '../db/types';
import type { ListingInput, ListingKind } from '../utils/validation';

const TABLES = { requests: 'assistance_requests', offers: 'assistance_offers' } as const;
const OWN_COLUMNS = {
  requests: 'r.quantity, r.status',
  offers: 'r.offer_type, r.availability, r.quantity_limit'
} as const;

export interface MemberListingRow {
  id: number;
  community_id: number;
  community_name: string;
  category_id: number;
  category_name: string;
  title: string;
  description: string;
  details: string | null;
  quantity?: string | null;
  status?: string;
  offer_type?: string;
  availability?: string;
  quantity_limit?: string | null;
  review_state: 'pending_review' | 'approved' | 'rejected';
  owner_membership_id: number | null;
  owner_name: string | null;
  withdrawn_at: Date | null;
  revision: number;
  created_at: Date;
  updated_at: Date;
}

const select = (kind: ListingKind) =>
  `SELECT r.id, r.community_id, m.name AS community_name, r.category_id, c.name AS category_name,
          r.title, r.description, r.details, ${OWN_COLUMNS[kind]}, r.review_state,
          r.owner_membership_id, p.display_name AS owner_name, r.withdrawn_at, r.revision,
          r.created_at, r.updated_at
     FROM ${TABLES[kind]} r
     JOIN communities m ON m.id = r.community_id
     JOIN categories c ON c.id = r.category_id
     LEFT JOIN community_members o ON o.id = r.owner_membership_id
     LEFT JOIN user_profiles p ON p.user_id = o.user_id`;

export interface Page {
  page: number;
  pageSize: number;
}

async function listWhere(db: Db, kind: ListingKind, where: string, params: SqlParam[], { page, pageSize }: Page) {
  // Both numbers were validated as whole numbers.
  const limit = Math.trunc(pageSize);
  const offset = Math.trunc((page - 1) * pageSize);
  const rows = await db.query<MemberListingRow>(
    `${select(kind)} WHERE ${where} ORDER BY r.created_at DESC, r.id DESC LIMIT ${limit} OFFSET ${offset}`,
    params
  );
  const counts = await db.query<{ total: number | string }>(
    `SELECT COUNT(*) AS total FROM ${TABLES[kind]} r WHERE ${where}`,
    params
  );
  return { rows, total: Number(counts[0]?.total ?? 0) };
}

export function listOwned(db: Db, kind: ListingKind, membershipIds: number[], page: Page) {
  const marks = membershipIds.map(() => '?').join(', ');
  return listWhere(db, kind, `r.owner_membership_id IN (${marks})`, membershipIds, page);
}

export function listForReview(
  db: Db,
  kind: ListingKind,
  communityId: number,
  state: 'pending' | 'reviewed',
  page: Page
) {
  const condition =
    state === 'pending'
      ? "r.review_state = 'pending_review' AND r.withdrawn_at IS NULL"
      : "r.review_state <> 'pending_review'";
  return listWhere(db, kind, `r.community_id = ? AND ${condition}`, [communityId], page);
}

export async function findMemberListing(db: Db, kind: ListingKind, id: number): Promise<MemberListingRow | undefined> {
  const rows = await db.query<MemberListingRow>(`${select(kind)} WHERE r.id = ?`, [id]);
  return rows[0];
}

export async function categoryIsActive(db: Db, id: number): Promise<boolean> {
  const rows = await db.query('SELECT id FROM categories WHERE id = ? AND active = 1', [id]);
  return rows.length > 0;
}

export async function insertListing(
  db: Tx,
  kind: ListingKind,
  input: ListingInput,
  owner: { membershipId: number; communityId: number },
  now: string
): Promise<number> {
  const shared = [owner.communityId, input.categoryId, input.title, input.description, input.details];
  const result =
    kind === 'requests'
      ? await db.execute(
          `INSERT INTO assistance_requests
             (community_id, category_id, title, description, details, quantity, status,
              owner_membership_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'published', ?, ?, ?)`,
          [...shared, input.quantity, owner.membershipId, now, now]
        )
      : await db.execute(
          `INSERT INTO assistance_offers
             (community_id, category_id, title, description, details, offer_type, availability,
              quantity_limit, owner_membership_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [...shared, input.offerType, input.availability, input.quantityLimit, owner.membershipId, now, now]
        );
  return result.insertId;
}

// Every edit sends the listing back for review, so approved text never changes unseen.
export async function updateOwned(
  db: Tx,
  kind: ListingKind,
  id: number,
  membershipId: number,
  input: ListingInput,
  now: string
): Promise<boolean> {
  const own =
    kind === 'requests'
      ? { sql: 'quantity = ?', params: [input.quantity] }
      : {
          sql: 'offer_type = ?, availability = ?, quantity_limit = ?',
          params: [input.offerType, input.availability, input.quantityLimit]
        };
  const result = await db.execute(
    `UPDATE ${TABLES[kind]}
        SET category_id = ?, title = ?, description = ?, details = ?, ${own.sql},
            review_state = 'pending_review', reviewed_at = NULL, reviewed_by_membership_id = NULL,
            revision = revision + 1, updated_at = ?
      WHERE id = ? AND owner_membership_id = ? AND withdrawn_at IS NULL`,
    [input.categoryId, input.title, input.description, input.details, ...own.params, now, id, membershipId]
  );
  return result.affectedRows === 1;
}

export async function withdrawOwned(
  db: Tx,
  kind: ListingKind,
  id: number,
  membershipId: number,
  now: string
): Promise<boolean> {
  const result = await db.execute(
    `UPDATE ${TABLES[kind]} SET withdrawn_at = ?, updated_at = ?
      WHERE id = ? AND owner_membership_id = ? AND withdrawn_at IS NULL`,
    [now, now, id, membershipId]
  );
  return result.affectedRows === 1;
}

// Decides a pending listing, but only the version the coordinator was shown, and never
// their own.
export async function decide(
  db: Tx,
  kind: ListingKind,
  decision: {
    id: number;
    communityId: number;
    reviewerId: number;
    revision: number;
    state: 'approved' | 'rejected';
    now: string;
  }
): Promise<boolean> {
  const result = await db.execute(
    `UPDATE ${TABLES[kind]}
        SET review_state = ?, reviewed_at = ?, reviewed_by_membership_id = ?, updated_at = ?
      WHERE id = ? AND community_id = ? AND revision = ? AND review_state = 'pending_review'
        AND withdrawn_at IS NULL AND (owner_membership_id IS NULL OR owner_membership_id <> ?)`,
    [
      decision.state,
      decision.now,
      decision.reviewerId,
      decision.now,
      decision.id,
      decision.communityId,
      decision.revision,
      decision.reviewerId
    ]
  );
  return result.affectedRows === 1;
}
