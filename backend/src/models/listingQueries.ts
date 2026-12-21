import type { Db, SqlParam } from '../db/types';
import { escapeLike } from './likeEscape';
import { publicWhere } from './visibility';

// Shared by requests and offers: both are listings in one community and one
// category, read through the same approval rule, filters, order and paging.

export interface ListingFilters {
  search?: string;
  categoryId?: number;
  communityId?: number;
  // The value of the table's own type column: status for requests, offer_type for offers.
  kind?: string;
}

export interface ListingSpec {
  table: 'assistance_requests' | 'assistance_offers';
  kindColumn: 'status' | 'offer_type';
  // Columns that only this table has, written with the alias r.
  ownColumns: string;
}

export interface ListingRowBase {
  id: number;
  title: string;
  description: string;
  details: string | null;
  created_at: Date;
  category_id: number;
  category_code: string;
  category_name: string;
  community_id: number;
  community_name: string;
  community_city: string;
  community_province: string;
}

function buildWhere(spec: ListingSpec, filters: ListingFilters, extra: readonly string[] = []) {
  const conditions: string[] = [...extra];
  const params: SqlParam[] = [];
  if (filters.search !== undefined) {
    conditions.push("(r.title LIKE ? ESCAPE '!' OR r.description LIKE ? ESCAPE '!')");
    const pattern = `%${escapeLike(filters.search)}%`;
    params.push(pattern, pattern);
  }
  if (filters.categoryId !== undefined) {
    conditions.push('r.category_id = ?');
    params.push(filters.categoryId);
  }
  if (filters.communityId !== undefined) {
    conditions.push('r.community_id = ?');
    params.push(filters.communityId);
  }
  if (filters.kind !== undefined) {
    conditions.push(`r.${spec.kindColumn} = ?`);
    params.push(filters.kind);
  }
  return { where: publicWhere('r', conditions), params };
}

function selectFrom(spec: ListingSpec): string {
  return `SELECT r.id, r.title, r.description, r.details, r.created_at, ${spec.ownColumns},
    c.id AS category_id, c.code AS category_code, c.name AS category_name,
    m.id AS community_id, m.name AS community_name, m.city AS community_city,
    m.province AS community_province
  FROM ${spec.table} r
  JOIN categories c ON c.id = r.category_id
  JOIN communities m ON m.id = r.community_id`;
}

export async function listListings<Row>(
  db: Db,
  spec: ListingSpec,
  filters: ListingFilters,
  page: number,
  pageSize: number
): Promise<{ rows: Row[]; total: number }> {
  const { where, params } = buildWhere(spec, filters);
  // LIMIT and OFFSET come from already-validated whole numbers, never from user text.
  const limit = Math.trunc(pageSize);
  const offset = Math.trunc((page - 1) * pageSize);

  const rows = await db.query<Row>(
    `${selectFrom(spec)} ${where} ORDER BY r.created_at DESC, r.id DESC LIMIT ${limit} OFFSET ${offset}`,
    params
  );
  const counts = await db.query<{ total: number | string }>(
    `SELECT COUNT(*) AS total FROM ${spec.table} r ${where}`,
    params
  );
  return { rows, total: Number(counts[0]?.total ?? 0) };
}

export async function findListing<Row>(db: Db, spec: ListingSpec, id: number): Promise<Row | undefined> {
  const { where, params } = buildWhere(spec, {}, ['r.id = ?']);
  const rows = await db.query<Row>(`${selectFrom(spec)} ${where} LIMIT 1`, [...params, id]);
  return rows[0];
}
