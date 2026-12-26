import { createConnection } from 'mysql2/promise';
import { describeTarget, parseDatabaseUrl, toConnectionOptions } from '../../src/db/databaseUrl';
import { createDb } from '../../src/db/pool';
import type { DbHandle } from '../../src/db/pool';
import { checkTestTarget } from '../../scripts/lib/guards';
import { applyMigrations, readMigrations } from '../../scripts/lib/migrator';

// The safety check runs once, before anything connects. It reads the three
// connection variables only to compare them. It never connects to them.
export const testTarget = checkTestTarget({
  nodeEnv: process.env.NODE_ENV,
  testUrl: process.env.TEST_DATABASE_URL,
  databaseUrl: process.env.DATABASE_URL,
  migrationUrl: process.env.MIGRATION_DATABASE_URL
});

export interface Fixtures {
  categoryId: (code: string) => number;
  communityIds: { a: number; b: number };
}

const REVIEW_STATES = ['approved', 'pending_review', 'rejected'] as const;

// Gives the test database a clean start: drops this project's tables, applies the
// migrations, then loads the fixtures. Throws, before touching anything, if the
// guard did not approve the target.
export async function resetTestDatabase(): Promise<{ handle: DbHandle; fixtures: Fixtures }> {
  if (testTarget.status !== 'ok') {
    throw new Error(
      testTarget.status === 'refuse' ? testTarget.reason : 'The test database is not configured.'
    );
  }
  const target = parseDatabaseUrl(process.env.TEST_DATABASE_URL ?? '');
  const connection = await createConnection(toConnectionOptions(target));
  try {
    await connection.query(
      'DROP TABLE IF EXISTS profile_photos, notifications, assistance_matches, assistance_offers, assistance_requests, sessions, invitations, community_members, user_profiles, users, categories, communities, schema_migrations'
    );
    await applyMigrations(connection, readMigrations());

    const [categories] = await connection.query('SELECT id, code FROM categories');
    const categoryIds = new Map((categories as { id: number; code: string }[]).map((row) => [row.code, row.id]));
    const categoryId = (code: string): number => {
      const id = categoryIds.get(code);
      if (id === undefined) {
        throw new Error(`Test category "${code}" is missing.`);
      }
      return id;
    };

    const insertCommunity = async (name: string): Promise<number> => {
      const [result] = await connection.execute(
        'INSERT INTO communities (name, city, province) VALUES (?, ?, ?)',
        [name, 'Test City', 'Test Province']
      );
      return (result as { insertId: number }).insertId;
    };
    const a = await insertCommunity('Test Barangay A');
    const b = await insertCommunity('Test Barangay B');

    // For every review state: one request and one offer that match the same searches
    // and filters, differing only in review_state. Only the approved ones may ever show.
    let minute = 0;
    for (const state of REVIEW_STATES) {
      minute += 1;
      const stamp = `2026-01-01 10:${String(minute).padStart(2, '0')}:00`;
      await connection.execute(
        `INSERT INTO assistance_requests
           (community_id, category_id, title, description, quantity, details, status, review_state, created_at, updated_at)
         VALUES (?, ?, ?, ?, '2 bags', 'Some details', 'published', ?, ?, ?)`,
        [a, categoryId('food-essentials'), `Rice request ${state}`, 'Rice for a family', state, stamp, stamp]
      );
      await connection.execute(
        `INSERT INTO assistance_offers
           (community_id, category_id, offer_type, title, description, availability, quantity_limit, details, review_state, created_at, updated_at)
         VALUES (?, ?, 'goods', ?, ?, 'Weekends', NULL, NULL, ?, ?, ?)`,
        [a, categoryId('food-essentials'), `Rice offer ${state}`, 'Rice to give', state, stamp, stamp]
      );
    }

    // Approved extras in another community, category and status or type, for the filters.
    // Their text holds literal % and _ characters, for the wildcard tests.
    await connection.execute(
      `INSERT INTO assistance_requests
         (community_id, category_id, title, description, status, review_state, created_at, updated_at)
       VALUES (?, ?, '100% discount_help', 'Tutoring for grade school', 'matched', 'approved', '2026-01-01 09:00:00', '2026-01-01 09:00:00')`,
      [b, categoryId('education')]
    );
    await connection.execute(
      `INSERT INTO assistance_offers
         (community_id, category_id, offer_type, title, description, availability, review_state, created_at, updated_at)
       VALUES (?, ?, 'skills', '100% free_tutoring', 'Teaching help', 'Evenings', 'approved', '2026-01-01 09:00:00', '2026-01-01 09:00:00')`,
      [b, categoryId('education')]
    );

    return { handle: createDb(process.env.TEST_DATABASE_URL ?? ''), fixtures: { categoryId, communityIds: { a, b } } };
  } finally {
    await connection.end();
  }
}

export const describeTestTarget = (): string =>
  testTarget.status === 'ok' ? describeTarget(testTarget.target) : 'no test database';
