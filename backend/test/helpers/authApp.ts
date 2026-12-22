import { createConnection } from 'mysql2/promise';
import type { Connection } from 'mysql2/promise';
import request from 'supertest';
import { createApp } from '../../src/app';
import { parseDatabaseUrl, toConnectionOptions } from '../../src/db/databaseUrl';
import { createAuthDb, createDb } from '../../src/db/pool';
import { checkTestTarget } from '../../scripts/lib/guards';

export const ORIGIN = 'http://localhost:5173';
export const SECRETS = {
  appOrigin: ORIGIN,
  sessionSecret: Buffer.alloc(32, 1).toString('base64'),
  invitationKey: Buffer.alloc(32, 2).toString('base64')
};
export const PASSWORD = 'a long enough password';

// The restricted account URL when given (held to the same safety rules as the test URL),
// otherwise the ordinary test account.
export function accountUrl(name: 'TEST_AUTH_DATABASE_URL' | 'TEST_OWNER_DATABASE_URL'): string {
  const url = process.env[name]?.trim();
  if (!url) return process.env.TEST_DATABASE_URL ?? '';
  const guard = checkTestTarget({
    nodeEnv: process.env.NODE_ENV,
    testUrl: url,
    databaseUrl: process.env.DATABASE_URL,
    migrationUrl: process.env.MIGRATION_DATABASE_URL
  });
  if (guard.status !== 'ok') throw new Error(`${name} is not a safe test database URL.`);
  return url;
}

export const connect = (url: string): Promise<Connection> =>
  createConnection({ ...toConnectionOptions(parseDatabaseUrl(url)), timezone: 'Z' });

// A fresh app (so fresh rate limits) with a clock the test can move.
export function authApp(url: string) {
  const clock = { time: Date.now() };
  const handle = createAuthDb(url);
  // Public data is read through its own connection, as in the real server.
  const reads = createDb(process.env.TEST_DATABASE_URL ?? '');
  const app = createApp({
    enableRequestLogging: false,
    db: reads.db,
    auth: { ...SECRETS, db: handle.db, now: () => clock.time }
  });
  const post = (path: string, body: object = {}) =>
    request(app).post(`/api/v1${path}`).set('Origin', ORIGIN).send(body);
  const close = () => Promise.all([handle.close(), reads.close()]);
  return { app, clock, handle, post, close };
}

export interface Signed {
  cookie: string;
  csrf: string;
}
