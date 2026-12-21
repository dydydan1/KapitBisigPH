import { createApp } from './app';
import { loadDatabaseConfig } from './config/database';
import { loadConfig } from './config/env';
import { loadEnvFile } from './config/loadEnvFile';
import { loadRateLimitConfig } from './config/rateLimit';
import { createDb } from './db/pool';
import type { DbHandle } from './db/pool';

// Load only the settings the API uses from the local .env file. Other lines in
// that file, such as the owner-only migration connection, are never loaded here.
loadEnvFile('.env', [
  'NODE_ENV',
  'PORT',
  'DATABASE_URL',
  'RATE_LIMIT_WINDOW_SECONDS',
  'RATE_LIMIT_MAX_REQUESTS'
]);

const config = loadConfig();
const { databaseUrl } = loadDatabaseConfig();

let database: DbHandle | undefined;
if (databaseUrl) {
  database = createDb(databaseUrl);
} else {
  console.warn('DATABASE_URL is not set. /api/v1/health works, but data endpoints will fail.');
}

const app = createApp({ db: database?.db, rateLimit: loadRateLimitConfig() });

const server = app.listen(config.port, () => {
  console.log(`Kapit-Bisig API listening on port ${config.port} (${config.nodeEnv}).`);
});

function shutdown(signal: string): void {
  console.log(`${signal} received. Shutting down.`);
  server.close(() => {
    void (database?.close() ?? Promise.resolve()).finally(() => process.exit(0));
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
