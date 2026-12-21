import { createPool } from 'mysql2/promise';
import type { RowDataPacket } from 'mysql2/promise';
import { parseDatabaseUrl, toConnectionOptions } from './databaseUrl';
import type { Db, SqlParam } from './types';

export interface DbHandle {
  db: Db;
  close(): Promise<void>;
}

// One small connection pool. execute() sends values as bound parameters, so
// they are never joined into the SQL text. Timestamps are read as UTC.
export function createDb(databaseUrl: string): DbHandle {
  const target = parseDatabaseUrl(databaseUrl);
  const pool = createPool({
    ...toConnectionOptions(target),
    timezone: 'Z',
    connectionLimit: 5,
    waitForConnections: true
  });

  return {
    db: {
      async query<T>(sql: string, params: readonly SqlParam[] = []): Promise<T[]> {
        const [rows] = await pool.execute<RowDataPacket[]>(sql, [...params]);
        return rows as unknown as T[];
      }
    },
    close: () => pool.end()
  };
}

// Used when DATABASE_URL is not set: data endpoints fail with a generic 500
// (the cause is logged) while /health keeps working.
export const unconfiguredDb: Db = {
  async query() {
    throw new Error('DATABASE_URL is not set, so the database cannot be used.');
  }
};
