import { describe, expect, it } from 'vitest';
import { loadDatabaseConfig } from '../src/config/database';
import { loadRateLimitConfig } from '../src/config/rateLimit';

describe('loadRateLimitConfig', () => {
  it('defaults to 60 requests per 60 seconds', () => {
    expect(loadRateLimitConfig({})).toEqual({ windowSeconds: 60, maxRequests: 60 });
  });

  it('reads the two variables', () => {
    expect(
      loadRateLimitConfig({ RATE_LIMIT_WINDOW_SECONDS: '10', RATE_LIMIT_MAX_REQUESTS: '5' })
    ).toEqual({ windowSeconds: 10, maxRequests: 5 });
  });

  it.each(['0', '-1', 'abc', '1.5'])('rejects %j', (value) => {
    expect(() => loadRateLimitConfig({ RATE_LIMIT_MAX_REQUESTS: value })).toThrow(
      'RATE_LIMIT_MAX_REQUESTS'
    );
    expect(() => loadRateLimitConfig({ RATE_LIMIT_WINDOW_SECONDS: value })).toThrow(
      'RATE_LIMIT_WINDOW_SECONDS'
    );
  });
});

describe('loadDatabaseConfig', () => {
  it('reads only DATABASE_URL', () => {
    expect(
      loadDatabaseConfig({
        DATABASE_URL: ' mysql://a:b@localhost/db ',
        MIGRATION_DATABASE_URL: 'mysql://x:y@localhost/other'
      })
    ).toEqual({ databaseUrl: 'mysql://a:b@localhost/db' });
  });

  it('treats a missing or blank value as not set', () => {
    expect(loadDatabaseConfig({})).toEqual({ databaseUrl: undefined });
    expect(loadDatabaseConfig({ DATABASE_URL: '  ' })).toEqual({ databaseUrl: undefined });
  });
});
