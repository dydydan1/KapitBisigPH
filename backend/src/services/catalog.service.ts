import type { Db } from '../db/types';
import { listCategories, listCommunities } from '../models/catalog.model';

export interface CategoryDto {
  id: string;
  code: string;
  label: string;
}

export interface CommunityDto {
  id: string;
  name: string;
  city: string;
  province: string;
}

export async function getCategories(db: Db): Promise<CategoryDto[]> {
  const rows = await listCategories(db);
  return rows.map((row) => ({ id: String(row.id), code: row.code, label: row.name }));
}

export async function getCommunities(db: Db): Promise<CommunityDto[]> {
  const rows = await listCommunities(db);
  return rows.map((row) => ({
    id: String(row.id),
    name: row.name,
    city: row.city,
    province: row.province
  }));
}
