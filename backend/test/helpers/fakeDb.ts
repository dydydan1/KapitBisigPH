import type { Db, SqlParam } from '../../src/db/types';

export interface RecordedQuery {
  sql: string;
  params: readonly SqlParam[];
}

// A stand-in for the database. It records every query and answers with whatever
// the given function returns, so tests can inspect the exact SQL that was built.
export function createFakeDb(answer: (query: RecordedQuery) => unknown[] = () => []) {
  const queries: RecordedQuery[] = [];
  const db: Db = {
    async query<T>(sql: string, params: readonly SqlParam[] = []): Promise<T[]> {
      const query = { sql, params };
      queries.push(query);
      return answer(query) as T[];
    }
  };
  return { db, queries };
}

export function listingRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 7,
    title: 'A title',
    description: 'A description',
    details: null,
    created_at: new Date('2026-12-01T08:30:00Z'),
    category_id: 3,
    category_code: 'education',
    category_name: 'Education',
    community_id: 2,
    community_name: 'Sample Barangay B',
    community_city: 'Sample City',
    community_province: 'Sample Province',
    quantity: null,
    status: 'published',
    offer_type: 'goods',
    availability: 'Weekends',
    quantity_limit: null,
    ...overrides
  };
}
