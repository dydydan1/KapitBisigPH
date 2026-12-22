// Coordinator creation, promotion, demotion and removal. Owner-run only.
import type { Connection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';

export type CoordinatorAction = 'create' | 'promote' | 'demote' | 'remove';

export interface CoordinatorChange {
  action: CoordinatorAction;
  communityId: number;
  email: string;
  // Needed only when "create" also has to create the account.
  account?: { displayName: string; passwordHash: string };
}

export class Refusal extends Error {}

async function rows(connection: Connection, sql: string, params: (string | number)[]): Promise<RowDataPacket[]> {
  const [result] = await connection.execute<RowDataPacket[]>(sql, params);
  return result;
}

async function write(connection: Connection, sql: string, params: (string | number)[]): Promise<number> {
  const [result] = await connection.execute<ResultSetHeader>(sql, params);
  return result.insertId;
}

const activeCoordinators = async (connection: Connection, communityId: number): Promise<number> => {
  const [row] = await rows(
    connection,
    `SELECT COUNT(*) AS total FROM community_members m JOIN users u ON u.id = m.user_id
      WHERE m.community_id = ? AND m.role = 'coordinator'
        AND m.membership_status = 'active' AND u.account_status = 'active'`,
    [communityId]
  );
  return Number(row?.total ?? 0);
};

async function apply(connection: Connection, change: CoordinatorChange): Promise<void> {
  const { action, communityId, email } = change;
  // Must stay the first statement: it serializes changes per community, and the later
  // reads then see everything committed before the lock was granted.
  const community = await rows(connection, 'SELECT id FROM communities WHERE id = ? FOR UPDATE', [communityId]);
  if (community.length === 0) throw new Refusal('That community does not exist.');

  const [user] = await rows(connection, 'SELECT id, account_status FROM users WHERE email = ?', [email]);
  if (user && user.account_status !== 'active') throw new Refusal('That account is disabled.');
  const [member] = user
    ? await rows(
        connection,
        'SELECT id, role, membership_status FROM community_members WHERE community_id = ? AND user_id = ?',
        [communityId, user.id]
      )
    : [];
  if (member && member.membership_status !== 'active') {
    throw new Refusal('That membership was removed. Reactivating it is not supported.');
  }

  if (action === 'create') {
    if ((await activeCoordinators(connection, communityId)) > 0) {
      throw new Refusal('This community already has a coordinator. Use "promote" instead.');
    }
    if (member) throw new Refusal('That person is already a member. Use "promote" instead.');
    let userId = user?.id as number | undefined;
    if (userId === undefined) {
      if (!change.account) throw new Refusal('A name and password are needed for a new account.');
      userId = await write(connection, 'INSERT INTO users (email, password_hash) VALUES (?, ?)', [
        email,
        change.account.passwordHash
      ]);
      await write(connection, 'INSERT INTO user_profiles (user_id, display_name) VALUES (?, ?)', [
        userId,
        change.account.displayName
      ]);
    }
    await write(connection, "INSERT INTO community_members (community_id, user_id, role) VALUES (?, ?, 'coordinator')", [
      communityId,
      userId
    ]);
    return;
  }

  if (!member) throw new Refusal('That person is not a member of this community.');
  if (action === 'promote') {
    if (member.role === 'coordinator') throw new Refusal('That person is already a coordinator.');
    await write(
      connection,
      "UPDATE community_members SET role = 'coordinator', status_changed_at = UTC_TIMESTAMP() WHERE id = ?",
      [member.id]
    );
    return;
  }

  if (action === 'demote' && member.role !== 'coordinator') throw new Refusal('That person is not a coordinator.');
  await write(
    connection,
    action === 'demote'
      ? "UPDATE community_members SET role = 'member', status_changed_at = UTC_TIMESTAMP() WHERE id = ?"
      : "UPDATE community_members SET membership_status = 'revoked', status_changed_at = UTC_TIMESTAMP() WHERE id = ?",
    [member.id]
  );
  if (member.role === 'coordinator' && (await activeCoordinators(connection, communityId)) === 0) {
    throw new Refusal('Refused: this is the last active coordinator of the community.');
  }
}

// One transaction per operation. A deadlock is retried once, then reported.
export async function changeCoordinator(connection: Connection, change: CoordinatorChange): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    await connection.beginTransaction();
    try {
      await apply(connection, change);
      await connection.commit();
      return;
    } catch (error) {
      await connection.rollback();
      if ((error as { code?: string }).code !== 'ER_LOCK_DEADLOCK' || attempt === 2) {
        throw error;
      }
    }
  }
}
