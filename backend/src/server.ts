import { createApp } from './app';
import { loadAuthConfig, loadTrustProxyHops } from './config/auth';
import { loadDatabaseConfig } from './config/database';
import { loadConfig } from './config/env';
import { loadEnvFile } from './config/loadEnvFile';
import { loadRateLimitConfig } from './config/rateLimit';
import { createAuthDb, createDb } from './db/pool';
import type { AuthDbHandle, DbHandle } from './db/pool';
import { repairNotifications } from './services/notifications.service';
import { cleanUpSessions } from './services/sessions.service';

// Load only the settings the API uses from the local .env file. Other lines in
// that file, such as the owner-only migration connection, are never loaded here.
loadEnvFile('.env', [
  'NODE_ENV',
  'PORT',
  'DATABASE_URL',
  'RATE_LIMIT_WINDOW_SECONDS',
  'RATE_LIMIT_MAX_REQUESTS',
  'AUTH_DATABASE_URL',
  'APP_ORIGIN',
  'SESSION_SECRET',
  'INVITATION_HMAC_KEY',
  'TRUST_PROXY_HOPS'
]);

const config = loadConfig();
const { databaseUrl } = loadDatabaseConfig();

let database: DbHandle | undefined;
if (databaseUrl) {
  database = createDb(databaseUrl);
} else {
  console.warn('DATABASE_URL is not set. /api/v1/health works, but data endpoints will fail.');
}

const authConfig = loadAuthConfig();
let accounts: AuthDbHandle | undefined;
if (authConfig) {
  accounts = createAuthDb(authConfig.databaseUrl);
  const db = accounts.db;
  const repair = () =>
    repairNotifications(db, Date.now()).catch((error: unknown) => console.error('Notification repair failed:', error));
  void repair();
  setInterval(() => {
    cleanUpSessions(db, Date.now()).catch((error: unknown) => console.error('Session cleanup failed:', error));
    void repair();
  }, 60 * 60_000).unref();
} else {
  console.warn('AUTH_DATABASE_URL is not set, so sign-in is turned off.');
}

const app = createApp({
  db: database?.db,
  rateLimit: loadRateLimitConfig(),
  trustProxyHops: loadTrustProxyHops(),
  auth: authConfig && accounts ? { ...authConfig, db: accounts.db } : undefined
});

const server = app.listen(config.port, () => {
  console.log(`Kapit-Bisig API listening on port ${config.port} (${config.nodeEnv}).`);
});

function shutdown(signal: string): void {
  console.log(`${signal} received. Shutting down.`);
  server.close(() => {
    void Promise.all([database?.close(), accounts?.close()]).finally(() => process.exit(0));
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
