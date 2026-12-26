import { createConnection } from 'mysql2/promise';
import type { Connection } from 'mysql2/promise';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseDatabaseUrl, toConnectionOptions } from '../../src/db/databaseUrl';
import { applyMigrations, readMigrations } from '../../scripts/lib/migrator';
import { resetTestDatabase, testTarget } from '../helpers/testDatabase';

describe.skipIf(testTarget.status === 'skip')('migrations against the real database', () => {
  let connection: Connection;
  let closeApiHandle: () => Promise<void>;

  beforeAll(async () => {
    const { handle } = await resetTestDatabase();
    closeApiHandle = handle.close;
    connection = await createConnection(toConnectionOptions(parseDatabaseUrl(process.env.TEST_DATABASE_URL ?? '')));
  });
  afterAll(async () => {
    await connection?.end();
    await closeApiHandle?.();
  });

  it('record every file once, with its fingerprint', async () => {
    const [rows] = await connection.query('SELECT filename, checksum FROM schema_migrations ORDER BY filename');
    const files = readMigrations();
    expect(rows).toEqual(files.map((file) => ({ filename: file.filename, checksum: file.checksum })));
  });

  it('apply nothing a second time', async () => {
    const result = await applyMigrations(connection, readMigrations());
    expect(result.applied).toEqual([]);
    expect(result.skipped).toHaveLength(readMigrations().length);
  });

  it('refuse a file that was edited after it was applied', async () => {
    const [first, ...rest] = readMigrations();
    const edited = { ...first!, checksum: 'f'.repeat(64) };
    await expect(applyMigrations(connection, [edited, ...rest])).rejects.toThrow('was changed after it was applied');
  });

  it('create the listing, account and bookkeeping tables, all InnoDB', async () => {
    const [rows] = await connection.query(
      "SELECT table_name AS name, engine AS engine FROM information_schema.tables WHERE table_schema = DATABASE() ORDER BY table_name"
    );
    expect(rows).toEqual([
      { name: 'assistance_matches', engine: 'InnoDB' },
      { name: 'assistance_offers', engine: 'InnoDB' },
      { name: 'assistance_requests', engine: 'InnoDB' },
      { name: 'categories', engine: 'InnoDB' },
      { name: 'communities', engine: 'InnoDB' },
      { name: 'community_members', engine: 'InnoDB' },
      { name: 'invitations', engine: 'InnoDB' },
      { name: 'notifications', engine: 'InnoDB' },
      { name: 'profile_photos', engine: 'InnoDB' },
      { name: 'schema_migrations', engine: 'InnoDB' },
      { name: 'sessions', engine: 'InnoDB' },
      { name: 'user_profiles', engine: 'InnoDB' },
      { name: 'users', engine: 'InnoDB' }
    ]);
  });

  it('give new listings the pending_review state and refuse an unknown one', async () => {
    const [categories] = await connection.query("SELECT id FROM categories WHERE code = 'education'");
    const categoryId = (categories as { id: number }[])[0]?.id ?? 0;
    const [community] = await connection.execute("INSERT INTO communities (name, city, province) VALUES ('Default check', 'C', 'P')");
    const communityId = (community as { insertId: number }).insertId;

    await connection.execute(
      "INSERT INTO assistance_requests (community_id, category_id, title, description, status) VALUES (?, ?, 'default state', 'x', 'published')",
      [communityId, categoryId]
    );
    const [rows] = await connection.query("SELECT review_state FROM assistance_requests WHERE title = 'default state'");
    expect(rows).toEqual([{ review_state: 'pending_review' }]);

    await expect(
      connection.execute(
        "INSERT INTO assistance_requests (community_id, category_id, title, description, status, review_state) VALUES (?, ?, 't', 'x', 'published', 'maybe')",
        [communityId, categoryId]
      )
    ).rejects.toThrow();
  });

  it('keep listings tied to real communities and categories', async () => {
    await expect(
      connection.execute(
        "INSERT INTO assistance_offers (community_id, category_id, offer_type, title, description, availability) VALUES (99999, 99999, 'goods', 't', 'x', 'a')"
      )
    ).rejects.toThrow();
  });

  it('keep category codes unique', async () => {
    await expect(connection.execute("INSERT INTO categories (code, name) VALUES ('education', 'Duplicate')")).rejects.toThrow();
  });
});
