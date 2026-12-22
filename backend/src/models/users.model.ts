import type { Db, Tx } from '../db/types';

export interface CredentialRow {
  id: number;
  password_hash: string;
  account_status: 'active' | 'disabled';
}

export async function findCredentials(db: Db, email: string): Promise<CredentialRow | undefined> {
  const rows = await db.query<CredentialRow>(
    'SELECT id, password_hash, account_status FROM users WHERE email = ?',
    [email]
  );
  return rows[0];
}

// Only the columns the accounts connection is allowed to insert. The rest use defaults.
export async function insertUser(tx: Tx, email: string, passwordHash: string): Promise<number> {
  const result = await tx.execute('INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, passwordHash]);
  return result.insertId;
}

export async function insertProfile(tx: Tx, userId: number, displayName: string): Promise<void> {
  await tx.execute('INSERT INTO user_profiles (user_id, display_name) VALUES (?, ?)', [userId, displayName]);
}
