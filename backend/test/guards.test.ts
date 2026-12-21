import { describe, expect, it } from 'vitest';
import { checkMigrationTarget, checkSeedTarget, checkTestTarget } from '../scripts/lib/guards';

const DEV_API = 'mysql://api:pw@localhost:3306/kapitbisigph_dev';
const DEV_MIGRATE = 'mysql://migrate:pw@localhost:3306/kapitbisigph_dev';
const TEST = 'mysql://tester:pw@localhost:3306/kapitbisigph_test';

const refused = (result: { status: string }) => expect(result.status).toBe('refuse');

describe('checkTestTarget', () => {
  const base = { nodeEnv: 'test', testUrl: TEST, databaseUrl: DEV_API, migrationUrl: DEV_MIGRATE };

  it('accepts the exact local test database', () => {
    expect(checkTestTarget(base).status).toBe('ok');
  });

  it('skips when TEST_DATABASE_URL is not set', () => {
    const result = checkTestTarget({ ...base, testUrl: undefined });
    expect(result.status).toBe('skip');
    expect(JSON.stringify(result)).toContain('TEST_DATABASE_URL is not set');
    expect(checkTestTarget({ ...base, testUrl: '  ' }).status).toBe('skip');
  });

  it('refuses when NODE_ENV is not test', () => {
    refused(checkTestTarget({ ...base, nodeEnv: 'development' }));
    refused(checkTestTarget({ ...base, nodeEnv: undefined }));
  });

  it('refuses any database name other than exactly kapitbisigph_test', () => {
    for (const name of ['kapitbisigph_dev', 'kapitbisigph_test2', 'my_kapitbisigph_test', 'KAPITBISIGPH_TEST', 'kapitbisigph']) {
      refused(checkTestTarget({ ...base, testUrl: `mysql://t:pw@localhost:3306/${name}` }));
    }
  });

  it('refuses a server that is not this computer', () => {
    refused(checkTestTarget({ ...base, testUrl: 'mysql://t:pw@db.railway.internal:3306/kapitbisigph_test' }));
    refused(checkTestTarget({ ...base, testUrl: 'mysql://t:pw@203.0.113.5:3306/kapitbisigph_test' }));
  });

  it('refuses an unreadable URL', () => {
    refused(checkTestTarget({ ...base, testUrl: 'garbage' }));
  });

  it('refuses a test database that is also the API or migration database', () => {
    refused(checkTestTarget({ ...base, databaseUrl: TEST }));
    refused(checkTestTarget({ ...base, migrationUrl: 'mysql://other:pw@localhost:3306/kapitbisigph_test' }));
  });

  it('never puts a password in its message', () => {
    const result = checkTestTarget({ ...base, testUrl: 'mysql://t:topsecret@db.example.com:3306/kapitbisigph_test' });
    expect(JSON.stringify(result)).not.toContain('topsecret');
  });
});

describe('checkSeedTarget', () => {
  it('accepts the exact local development database', () => {
    expect(checkSeedTarget({ nodeEnv: 'development', migrationUrl: DEV_MIGRATE }).status).toBe('ok');
    expect(checkSeedTarget({ nodeEnv: undefined, migrationUrl: DEV_MIGRATE }).status).toBe('ok');
  });

  it('refuses production, a missing URL, other databases and other servers', () => {
    refused(checkSeedTarget({ nodeEnv: 'production', migrationUrl: DEV_MIGRATE }));
    refused(checkSeedTarget({ nodeEnv: 'development', migrationUrl: undefined }));
    refused(checkSeedTarget({ nodeEnv: 'development', migrationUrl: TEST }));
    refused(checkSeedTarget({ nodeEnv: 'development', migrationUrl: 'mysql://m:pw@localhost:3306/railway' }));
    refused(checkSeedTarget({ nodeEnv: 'development', migrationUrl: 'mysql://m:pw@db.example.com:3306/kapitbisigph_dev' }));
  });
});

describe('checkMigrationTarget', () => {
  const base = { migrationUrl: DEV_MIGRATE, databaseUrl: DEV_API, testUrl: TEST };

  it('accepts a local target with its own account', () => {
    expect(checkMigrationTarget(base).status).toBe('ok');
    expect(checkMigrationTarget({ ...base, migrationUrl: TEST.replace('tester', 'owner') }).status).toBe('ok');
  });

  it('refuses a missing or unreadable URL', () => {
    refused(checkMigrationTarget({ ...base, migrationUrl: undefined }));
    refused(checkMigrationTarget({ ...base, migrationUrl: 'garbage' }));
  });

  it('refuses a server that is not this computer', () => {
    refused(checkMigrationTarget({ ...base, migrationUrl: 'mysql://m:pw@db.railway.internal:3306/railway' }));
  });

  it('refuses to reuse the read-only API account or the test account', () => {
    refused(checkMigrationTarget({ ...base, migrationUrl: DEV_API }));
    refused(checkMigrationTarget({ ...base, migrationUrl: TEST }));
  });
});
