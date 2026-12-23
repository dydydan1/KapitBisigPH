import type { AuthDb, Tx } from '../db/types';
import {
  categoryIsActive,
  decide,
  findMemberListing,
  insertListing,
  listForReview,
  listOwned,
  updateOwned,
  withdrawOwned
} from '../models/memberListings.model';
import { hasActiveMatch, lockListing } from '../models/matches.model';
import type { MemberListingRow, Page } from '../models/memberListings.model';
import type { MembershipRow } from '../models/memberships.model';
import { HttpError } from '../utils/httpError';
import type { ListingInput, ListingKind } from '../utils/validation';
import { notifyReview } from './notifications.service';
import { toSqlDateTime } from './tokens';

const notFound = () => new HttpError(404, 'not_found', 'This could not be found.');
const withdrawn = () => new HttpError(409, 'withdrawn', 'This was withdrawn and can no longer change.');

function toDto(row: MemberListingRow) {
  return {
    id: String(row.id),
    communityId: String(row.community_id),
    communityName: row.community_name,
    categoryId: String(row.category_id),
    categoryName: row.category_name,
    title: row.title,
    description: row.description,
    details: row.details,
    quantity: row.quantity ?? null,
    status: row.status ?? null,
    offerType: row.offer_type ?? null,
    availability: row.availability ?? null,
    quantityLimit: row.quantity_limit ?? null,
    reviewState: row.review_state,
    withdrawn: row.withdrawn_at !== null,
    revision: row.revision,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString()
  };
}

// Coordinators also see who submitted it (display name only) and whether it is their own.
const toReviewDto = (row: MemberListingRow, reviewerId: number) => ({
  ...toDto(row),
  submittedBy: row.owner_name,
  isOwn: row.owner_membership_id === reviewerId
});

const paged = <T>(data: T[], page: Page, total: number) => ({
  data,
  page: { page: page.page, pageSize: page.pageSize, total }
});

export async function getOwnListings(db: AuthDb, kind: ListingKind, memberships: MembershipRow[], page: Page) {
  if (memberships.length === 0) {
    return paged([], page, 0);
  }
  const { rows, total } = await listOwned(db, kind, memberships.map((m) => m.id), page);
  return paged(rows.map(toDto), page, total);
}

// Another member's listing answers exactly like a missing one. So does a listing from a
// community the user no longer belongs to.
async function ownRow(db: AuthDb, kind: ListingKind, memberships: MembershipRow[], id: number) {
  const row = await findMemberListing(db, kind, id);
  const membership = memberships.find((m) => m.id === row?.owner_membership_id);
  if (!row || !membership) {
    throw notFound();
  }
  return { row, membershipId: membership.id };
}

export async function getOwnListing(db: AuthDb, kind: ListingKind, memberships: MembershipRow[], id: number) {
  return toDto((await ownRow(db, kind, memberships, id)).row);
}

// An accepted arrangement depends on both listings, so neither may change under it.
async function refuseWhileActive(tx: Tx, kind: ListingKind, id: number): Promise<void> {
  await lockListing(tx, kind, id);
  if (await hasActiveMatch(tx, kind, id)) {
    throw new HttpError(409, 'active_arrangement', 'Cancel the active arrangement before changing this.');
  }
}

async function checkCategory(db: AuthDb, categoryId: number): Promise<void> {
  if (!(await categoryIsActive(db, categoryId))) {
    throw new HttpError(400, 'validation_error', 'categoryId must be a category.');
  }
}

export async function createListing(
  db: AuthDb,
  kind: ListingKind,
  membership: MembershipRow,
  input: ListingInput,
  now: number
) {
  await checkCategory(db, input.categoryId);
  const owner = { membershipId: membership.id, communityId: membership.community_id };
  const id = await insertListing(db, kind, input, owner, toSqlDateTime(now));
  await notifyReview(db, kind, id);
  return getOwnListing(db, kind, [membership], id);
}

export async function editListing(
  db: AuthDb,
  kind: ListingKind,
  memberships: MembershipRow[],
  id: number,
  input: ListingInput,
  now: number
) {
  const { membershipId } = await ownRow(db, kind, memberships, id);
  await checkCategory(db, input.categoryId);
  const updated = await db.transaction(async (tx) => {
    await refuseWhileActive(tx, kind, id);
    return updateOwned(tx, kind, id, membershipId, input, toSqlDateTime(now));
  });
  if (!updated) {
    throw withdrawn();
  }
  await notifyReview(db, kind, id);
  return getOwnListing(db, kind, memberships, id);
}

export async function withdrawListing(
  db: AuthDb,
  kind: ListingKind,
  memberships: MembershipRow[],
  id: number,
  now: number
): Promise<void> {
  const { membershipId } = await ownRow(db, kind, memberships, id);
  const done = await db.transaction(async (tx) => {
    await refuseWhileActive(tx, kind, id);
    return withdrawOwned(tx, kind, id, membershipId, toSqlDateTime(now));
  });
  if (!done) {
    throw withdrawn();
  }
}

export async function getReviewQueue(
  db: AuthDb,
  kind: ListingKind,
  coordinator: MembershipRow,
  state: 'pending' | 'reviewed',
  page: Page
) {
  const { rows, total } = await listForReview(db, kind, coordinator.community_id, state, page);
  return paged(rows.map((row) => toReviewDto(row, coordinator.id)), page, total);
}

async function communityRow(db: AuthDb, kind: ListingKind, coordinator: MembershipRow, id: number) {
  const row = await findMemberListing(db, kind, id);
  if (!row || row.community_id !== coordinator.community_id) {
    throw notFound();
  }
  return row;
}

export async function getForReview(db: AuthDb, kind: ListingKind, coordinator: MembershipRow, id: number) {
  return toReviewDto(await communityRow(db, kind, coordinator, id), coordinator.id);
}

export async function reviewListing(
  db: AuthDb,
  kind: ListingKind,
  coordinator: MembershipRow,
  id: number,
  revision: number,
  state: 'approved' | 'rejected',
  now: number
): Promise<void> {
  const decided = await decide(db, kind, {
    id,
    communityId: coordinator.community_id,
    reviewerId: coordinator.id,
    revision,
    state,
    now: toSqlDateTime(now)
  });
  if (decided) return;

  // Nothing changed. Say why, without telling anything about other communities.
  const row = await communityRow(db, kind, coordinator, id);
  if (row.owner_membership_id === coordinator.id) {
    throw new HttpError(403, 'own_submission', 'Another coordinator has to review your own submission.');
  }
  if (row.withdrawn_at !== null) throw withdrawn();
  if (row.review_state !== 'pending_review') {
    throw new HttpError(409, 'already_reviewed', 'This was already reviewed.');
  }
  throw new HttpError(409, 'changed', 'This was edited after you opened it. Read it again.');
}
