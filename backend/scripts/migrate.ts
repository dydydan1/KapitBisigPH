// Owner-run: applies the SQL files in backend/migrations to the local development
// database, using MIGRATION_DATABASE_URL. The API never runs this and never reads that variable.
import { createConnection } from 'mysql2/promise';
import { loadEnvFile } from '../src/config/loadEnvFile';
import { describeTarget, toConnectionOptions } from '../src/db/databaseUrl';
import { checkMigrationTarget } from './lib/guards';
import { applyMigrations, readMigrations } from './lib/migrator';

async function main(): Promise<void> {
  loadEnvFile();
  const guard = checkMigrationTarget({
    migrationUrl: process.env.MIGRATION_DATABASE_URL,
    databaseUrl: process.env.DATABASE_URL,
    testUrl: process.env.TEST_DATABASE_URL
  });
  if (guard.status !== 'ok') {
    throw new Error(guard.reason);
  }
  const { target } = guard;
  console.log(`Migrating ${describeTarget(target)}`);

  const connection = await createConnection(toConnectionOptions(target));
  try {
    const result = await applyMigrations(connection, readMigrations(), console.log);
    console.log(`Done. Applied ${result.applied.length}, already applied ${result.skipped.length}.`);
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Migration failed.');
  process.exit(1);
});
