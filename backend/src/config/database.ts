// The API reads exactly one database setting: DATABASE_URL, the read-only account.
// It is optional so the server can still start (and serve /health) without it.

export interface DatabaseConfig {
  databaseUrl: string | undefined;
}

export function loadDatabaseConfig(env: NodeJS.ProcessEnv = process.env): DatabaseConfig {
  const value = env.DATABASE_URL?.trim();
  return { databaseUrl: value === undefined || value === '' ? undefined : value };
}
