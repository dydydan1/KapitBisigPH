import type { Db } from '../db/types';

// Reference lists. They return every community and every active category, with
// no counts, so they cannot reveal how many unapproved listings exist.

export interface CommunityRow {
  id: number;
  name: string;
  city: string;
  province: string;
}

export interface CategoryRow {
  id: number;
  code: string;
  name: string;
}

export const listCommunities = (db: Db) =>
  db.query<CommunityRow>('SELECT id, name, city, province FROM communities ORDER BY name, id');

export const listCategories = (db: Db) =>
  db.query<CategoryRow>('SELECT id, code, name FROM categories WHERE active = 1 ORDER BY id');
