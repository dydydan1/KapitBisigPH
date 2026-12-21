// Owner-run: loads invented sample communities, requests and offers into the local
// kapitbisigph_dev database, using MIGRATION_DATABASE_URL. Run the migrations first.
// Every sample row is set to approved so the public pages have something to show.
import { createConnection } from 'mysql2/promise';
import { loadEnvFile } from '../src/config/loadEnvFile';
import { describeTarget, toConnectionOptions } from '../src/db/databaseUrl';
import { checkSeedTarget } from './lib/guards';
import { SAMPLE_COMMUNITIES, SAMPLE_OFFERS, SAMPLE_REQUESTS } from './seedData';

// Each listing is a few hours older than the one before, so the newest-first order is stable.
function hoursAgo(index: number): string {
  return new Date(Date.now() - index * 6 * 3_600_000).toISOString().slice(0, 19).replace('T', ' ');
}

async function main(): Promise<void> {
  loadEnvFile();
  const guard = checkSeedTarget({
    nodeEnv: process.env.NODE_ENV,
    migrationUrl: process.env.MIGRATION_DATABASE_URL
  });
  if (guard.status !== 'ok') {
    throw new Error(guard.reason);
  }
  const { target } = guard;
  console.log(`Seeding ${describeTarget(target)}`);

  const connection = await createConnection(toConnectionOptions(target));

  try {
    const [existing] = await connection.query('SELECT COUNT(*) AS total FROM communities');
    if (Number((existing as { total: number }[])[0]?.total) > 0) {
      console.log('Communities already exist, so nothing was added.');
      return;
    }

    const [categoryRows] = await connection.query('SELECT id, code FROM categories');
    const categoryIds = new Map((categoryRows as { id: number; code: string }[]).map((row) => [row.code, row.id]));
    const categoryId = (code: string): number => {
      const id = categoryIds.get(code);
      if (id === undefined) {
        throw new Error(`Category "${code}" is missing. Run the migrations first.`);
      }
      return id;
    };

    await connection.beginTransaction();
    try {
      const communityIds: number[] = [];
      for (const community of SAMPLE_COMMUNITIES) {
        const [result] = await connection.execute(
          'INSERT INTO communities (name, city, province) VALUES (?, ?, ?)',
          [community.name, community.city, community.province]
        );
        communityIds.push((result as { insertId: number }).insertId);
      }

      for (const [index, request] of SAMPLE_REQUESTS.entries()) {
        await connection.execute(
          `INSERT INTO assistance_requests
             (community_id, category_id, title, description, quantity, details, status, review_state, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'approved', ?, ?)`,
          [
            communityIds[request.community] ?? 0,
            categoryId(request.category),
            request.title,
            request.description,
            request.quantity,
            request.details,
            request.status,
            hoursAgo(index),
            hoursAgo(index)
          ]
        );
      }

      for (const [index, offer] of SAMPLE_OFFERS.entries()) {
        await connection.execute(
          `INSERT INTO assistance_offers
             (community_id, category_id, offer_type, title, description, availability, quantity_limit, details, review_state, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved', ?, ?)`,
          [
            communityIds[offer.community] ?? 0,
            categoryId(offer.category),
            offer.type,
            offer.title,
            offer.description,
            offer.availability,
            offer.quantityLimit,
            offer.details,
            hoursAgo(index),
            hoursAgo(index)
          ]
        );
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }
    console.log(
      `Added ${SAMPLE_COMMUNITIES.length} communities, ${SAMPLE_REQUESTS.length} requests and ${SAMPLE_OFFERS.length} offers.`
    );
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Seeding failed.');
  process.exit(1);
});
