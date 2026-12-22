import type { Db, Tx } from '../db/types';

export type Role = 'member' | 'coordinator';

export interface MembershipRow {
  id: number;
  community_id: number;
  community_name: string;
  role: Role;
}

export function findActiveMemberships(db: Db, userId: number): Promise<MembershipRow[]> {
  return db.query<MembershipRow>(
    `SELECT m.id, m.community_id, c.name AS community_name, m.role
       FROM community_members m
       JOIN communities c ON c.id = m.community_id
      WHERE m.user_id = ? AND m.membership_status = 'active'
      ORDER BY c.name, m.id`,
    [userId]
  );
}

export async function insertMember(tx: Tx, communityId: number, userId: number): Promise<void> {
  await tx.execute("INSERT INTO community_members (community_id, user_id, role) VALUES (?, ?, 'member')", [
    communityId,
    userId
  ]);
}
