import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Connection, RowDataPacket } from 'mysql2/promise';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { changeCoordinator } from '../../scripts/lib/coordinators';
import type { CoordinatorAction } from '../../scripts/lib/coordinators';
import { applyMigrations, readMigrations } from '../../scripts/lib/migrator';
import { accountUrl, connect } from '../helpers/authApp';
import { resetTestDatabase, testTarget } from '../helpers/testDatabase';

describe.skipIf(testTarget.status === 'skip')('owner coordinator changes and rollback', () => {
  let admin: Connection;
  let owner: Connection;
  let second: Connection;
  let closeReads: () => Promise<void>;
  let community: number;

  const account = { displayName: 'Coordinator', passwordHash: 'not-a-real-hash' };
  const change = (action: CoordinatorAction, email: string, connection = owner) =>
    changeCoordinator(connection, { action, communityId: community, email, account });
  const coordinators = async () => {
    const [rows] = await admin.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS total FROM community_members WHERE role = 'coordinator' AND membership_status = 'active'"
    );
    return Number(rows[0]!.total);
  };
  async function addMember(email: string) {
    await admin.execute('INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, 'x']);
    await admin.execute(
      "INSERT INTO community_members (community_id, user_id, role) SELECT ?, id, 'member' FROM users WHERE email = ?",
      [community, email]
    );
  }

  beforeAll(async () => {
    const reset = await resetTestDatabase();
    closeReads = reset.handle.close;
    community = reset.fixtures.communityIds.a;
    admin = await connect(process.env.TEST_DATABASE_URL ?? '');
    owner = await connect(accountUrl('TEST_OWNER_DATABASE_URL'));
    second = await connect(accountUrl('TEST_OWNER_DATABASE_URL'));
  });
  beforeEach(async () => {
    for (const table of ['notifications', 'sessions', 'invitations', 'community_members', 'user_profiles', 'users']) {
      await admin.query(`DELETE FROM ${table}`);
    }
    await change('create', 'first@example.test');
  });
  afterAll(async () => {
    await Promise.all([admin?.end(), owner?.end(), second?.end(), closeReads?.()]);
  });

  it('creates only the first coordinator', async () => {
    await expect(change('create', 'next@example.test')).rejects.toThrow('already has a coordinator');
    expect(await coordinators()).toBe(1);
  });

  it('never demotes or removes the last active coordinator', async () => {
    await expect(change('demote', 'first@example.test')).rejects.toThrow('last active coordinator');
    await expect(change('remove', 'first@example.test')).rejects.toThrow('last active coordinator');
    expect(await coordinators()).toBe(1);
  });

  it('promotes, demotes and removes, and never reactivates', async () => {
    await addMember('m@example.test');
    await change('promote', 'm@example.test');
    await change('demote', 'first@example.test');
    await change('remove', 'first@example.test');
    for (const action of ['promote', 'create', 'demote'] as const) {
      await expect(change(action, 'first@example.test')).rejects.toThrow('Reactivating it is not supported');
    }
    expect(await coordinators()).toBe(1);
  });

  it('keeps a coordinator when two changes run at once', async () => {
    await addMember('m@example.test');
    await change('promote', 'm@example.test');
    for (let round = 0; round < 10; round += 1) {
      const results = await Promise.allSettled([
        change('demote', 'first@example.test', owner),
        change('demote', 'm@example.test', second)
      ]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await coordinators()).toBe(1);
      await admin.query("UPDATE community_members SET role = 'coordinator'");
    }
  });

  it('waits for the community row lock before counting', async () => {
    await addMember('m@example.test');
    await change('promote', 'm@example.test');
    await admin.beginTransaction();
    await admin.execute('SELECT id FROM communities WHERE id = ? FOR UPDATE', [community]);
    let done = false;
    const pending = change('demote', 'first@example.test').then(() => (done = true));
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(done).toBe(false);
    await admin.commit();
    await pending;
    expect(done).toBe(true);
  });

  it('retries a deadlock once, then fails without committing', async () => {
    const calls: string[] = [];
    const deadlocking = {
      beginTransaction: async () => calls.push('begin'),
      execute: async () => {
        throw Object.assign(new Error('deadlock'), { code: 'ER_LOCK_DEADLOCK' });
      },
      commit: async () => calls.push('commit'),
      rollback: async () => calls.push('rollback')
    } as unknown as Connection;
    await expect(change('demote', 'first@example.test', deadlocking)).rejects.toThrow('deadlock');
    expect(calls).toEqual(['begin', 'rollback', 'begin', 'rollback']);
  });

  describe.skipIf(!process.env.TEST_OWNER_DATABASE_URL)('the owner account grants', () => {
    it('refuse everything the script must not do', async () => {
      for (const sql of [
        'DELETE FROM community_members',
        'DELETE FROM users',
        "UPDATE users SET password_hash = 'x'",
        "UPDATE communities SET name = 'x'",
        'SELECT * FROM sessions',
        'SELECT * FROM invitations'
      ]) {
        await expect(owner.query(sql), sql).rejects.toThrow(/denied/i);
      }
    });
  });

  // Last, because it drops the account tables.
  it('rolls back 0015 to 0006 without touching Phase 3, and migrates again', async () => {
    const snapshot = async () => {
      const result: unknown[] = [];
      for (const table of ['communities', 'categories', 'assistance_requests', 'assistance_offers']) {
        const [rows] = await admin.query(`SELECT * FROM ${table} ORDER BY id`);
        // The columns 0011 and 0012 add are expected to disappear.
        const added = ['owner_membership_id', 'withdrawn_at', 'reviewed_at', 'reviewed_by_membership_id', 'revision'];
        result.push((rows as RowDataPacket[]).map((row) => Object.entries(row).filter(([key]) => !added.includes(key))));
      }
      return result;
    };
    const before = await snapshot();
    const directory = path.resolve(__dirname, '..', '..', 'rollbacks');
    for (const file of readdirSync(directory).sort().reverse()) {
      for (const statement of readFileSync(path.join(directory, file), 'utf8').split(';')) {
        if (statement.replace(/^\s*--.*$/gm, '').trim()) await admin.query(statement);
      }
    }
    const [tables] = await admin.query<RowDataPacket[]>('SHOW TABLES');
    expect(tables).toHaveLength(5);
    expect(await snapshot()).toEqual(before);
    const result = await applyMigrations(admin, readMigrations());
    expect(result.applied).toHaveLength(10);
  });
});
