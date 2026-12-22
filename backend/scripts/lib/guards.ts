import { isLoopbackHost, parseDatabaseUrl } from '../../src/db/databaseUrl';
import type { DatabaseTarget } from '../../src/db/databaseUrl';

// Safety checks that run before any owner-run script or database test touches data.
// Each refuses unless its target is exactly where it should be. Messages never
// contain a connection string or password.

export const DEV_DATABASE_NAME = 'kapitbisigph_dev';
export const TEST_DATABASE_NAME = 'kapitbisigph_test';

export type GuardResult<T> =
  | { status: 'ok'; target: T }
  | { status: 'skip'; reason: string }
  | { status: 'refuse'; reason: string };

const refuse = (reason: string): { status: 'refuse'; reason: string } => ({ status: 'refuse', reason });

function parse(url: string | undefined): DatabaseTarget | undefined {
  if (url === undefined || url.trim() === '') {
    return undefined;
  }
  try {
    return parseDatabaseUrl(url.trim());
  } catch {
    return undefined;
  }
}

const isLocal = (target: DatabaseTarget): boolean => isLoopbackHost(target.host);
const sameDatabase = (a: DatabaseTarget, b: DatabaseTarget): boolean =>
  a.host === b.host && a.port === b.port && a.database === b.database;
const sameAccount = (a: DatabaseTarget, b: DatabaseTarget): boolean =>
  sameDatabase(a, b) && a.user === b.user;

export interface TestGuardInput {
  nodeEnv: string | undefined;
  testUrl: string | undefined;
  databaseUrl: string | undefined;
  migrationUrl: string | undefined;
}

// Automated database tests. A missing TEST_DATABASE_URL skips them. One that is set
// but unsafe is refused, so the run fails before touching any data.
export function checkTestTarget(input: TestGuardInput): GuardResult<DatabaseTarget> {
  if (input.testUrl === undefined || input.testUrl.trim() === '') {
    return { status: 'skip', reason: 'TEST_DATABASE_URL is not set, so the database tests are skipped.' };
  }
  if (input.nodeEnv !== 'test') {
    return refuse('Database tests run only when NODE_ENV is "test".');
  }
  const target = parse(input.testUrl);
  if (!target) {
    return refuse('TEST_DATABASE_URL is not a valid mysql:// URL.');
  }
  if (target.database !== TEST_DATABASE_NAME) {
    return refuse(`TEST_DATABASE_URL must point to the database "${TEST_DATABASE_NAME}", exactly.`);
  }
  if (!isLocal(target)) {
    return refuse('TEST_DATABASE_URL must point to this computer (localhost).');
  }
  for (const other of [parse(input.databaseUrl), parse(input.migrationUrl)]) {
    if (other && sameDatabase(target, other)) {
      return refuse('TEST_DATABASE_URL must not point at the same database as the API or migration connection.');
    }
  }
  return { status: 'ok', target };
}

export interface SeedGuardInput {
  nodeEnv: string | undefined;
  migrationUrl: string | undefined;
}

// The development seed. It sets sample listings to approved, so it must never reach production.
export function checkSeedTarget(input: SeedGuardInput): GuardResult<DatabaseTarget> {
  if (input.nodeEnv === 'production') {
    return refuse('The seed does not run when NODE_ENV is "production".');
  }
  if (input.migrationUrl === undefined || input.migrationUrl.trim() === '') {
    return refuse('MIGRATION_DATABASE_URL is not set.');
  }
  const target = parse(input.migrationUrl);
  if (!target) {
    return refuse('MIGRATION_DATABASE_URL is not a valid mysql:// URL.');
  }
  if (target.database !== DEV_DATABASE_NAME) {
    return refuse(`The seed runs only against the database "${DEV_DATABASE_NAME}", exactly.`);
  }
  if (!isLocal(target)) {
    return refuse('The seed runs only against this computer (localhost).');
  }
  return { status: 'ok', target };
}

export interface MigrationGuardInput {
  migrationUrl: string | undefined;
  databaseUrl: string | undefined;
  testUrl: string | undefined;
}

// The migration runner. In Phase 3 it is limited to this computer. It must use its own
// account, never the read-only API account or the test account.
export function checkMigrationTarget(input: MigrationGuardInput): GuardResult<DatabaseTarget> {
  if (input.migrationUrl === undefined || input.migrationUrl.trim() === '') {
    return refuse('MIGRATION_DATABASE_URL is not set.');
  }
  const target = parse(input.migrationUrl);
  if (!target) {
    return refuse('MIGRATION_DATABASE_URL is not a valid mysql:// URL.');
  }
  if (!isLocal(target)) {
    return refuse('The migration runner is limited to this computer (localhost) in Phase 3.');
  }
  for (const [name, other] of [
    ['DATABASE_URL', parse(input.databaseUrl)],
    ['TEST_DATABASE_URL', parse(input.testUrl)]
  ] as const) {
    if (other && sameAccount(target, other)) {
      return refuse(`MIGRATION_DATABASE_URL must use a different account or database than ${name}.`);
    }
  }
  return { status: 'ok', target };
}

export interface OwnerGuardInput {
  nodeEnv: string | undefined;
  ownerUrl: string | undefined;
}

// The coordinator script. Local development database only, never production or a remote host.
export function checkOwnerTarget(input: OwnerGuardInput): GuardResult<DatabaseTarget> {
  if (input.nodeEnv === 'production') {
    return refuse('The coordinator script does not run when NODE_ENV is "production".');
  }
  const target = parse(input.ownerUrl);
  if (!target) {
    return refuse('OWNER_DATABASE_URL is missing or is not a valid mysql:// URL.');
  }
  if (target.database !== DEV_DATABASE_NAME || !isLocal(target)) {
    return refuse(`The coordinator script runs only against "${DEV_DATABASE_NAME}" on this computer.`);
  }
  return { status: 'ok', target };
}
