import type { AuthDb } from '../db/types';

export async function savePhoto(db: AuthDb, userId: number, image: Buffer, now: string): Promise<void> {
  await db.execute(
    `INSERT INTO profile_photos (user_id, image, updated_at) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE image = ?, updated_at = ?`,
    [userId, image, now, image, now]
  );
}

export async function deletePhoto(db: AuthDb, userId: number): Promise<void> {
  await db.execute('DELETE FROM profile_photos WHERE user_id = ?', [userId]);
}

export async function findPhoto(db: AuthDb, userId: number): Promise<Buffer | undefined> {
  const rows = await db.query<{ image: Buffer }>('SELECT image FROM profile_photos WHERE user_id = ?', [userId]);
  return rows[0]?.image;
}

// Only an active member of a community the viewer also belongs to.
export async function findMemberPhoto(
  db: AuthDb,
  membershipId: number,
  communityIds: readonly number[]
): Promise<Buffer | undefined> {
  if (communityIds.length === 0) return undefined;
  const list = communityIds.map(() => '?').join(', ');
  const rows = await db.query<{ image: Buffer }>(
    `SELECT p.image FROM community_members c JOIN profile_photos p ON p.user_id = c.user_id
      WHERE c.id = ? AND c.membership_status = 'active' AND c.community_id IN (${list})`,
    [membershipId, ...communityIds]
  );
  return rows[0]?.image;
}
