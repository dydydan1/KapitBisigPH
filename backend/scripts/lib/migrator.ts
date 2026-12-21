import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Connection } from 'mysql2/promise';

// Plain SQL migrations with a small runner. Each file holds exactly one statement and
// the runner applies unapplied files in filename order, once each.
// Known limit: most schema changes in MySQL commit immediately and cannot be rolled
// back as a group. A file is recorded as applied only after it fully succeeds.

export const MIGRATIONS_DIR = path.resolve(__dirname, '..', '..', 'migrations');
export const BOOKKEEPING_TABLE = 'schema_migrations';

// Line endings are normalized, so Windows and Linux checkouts give the same fingerprint.
export function checksumOf(sql: string): string {
  return createHash('sha256').update(sql.replace(/\r\n/g, '\n')).digest('hex');
}

export interface MigrationFile {
  filename: string;
  sql: string;
  checksum: string;
}

export function readMigrations(dir: string = MIGRATIONS_DIR): MigrationFile[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.sql'))
    .sort()
    .map((filename) => {
      const sql = readFileSync(path.join(dir, filename), 'utf8');
      return { filename, sql, checksum: checksumOf(sql) };
    });
}

export interface MigrationResult {
  applied: string[];
  skipped: string[];
}

export async function applyMigrations(
  connection: Connection,
  files: readonly MigrationFile[],
  log: (message: string) => void = () => undefined
): Promise<MigrationResult> {
  await connection.query(
    `CREATE TABLE IF NOT EXISTS ${BOOKKEEPING_TABLE} (
       filename VARCHAR(255) NOT NULL,
       applied_at DATETIME NOT NULL,
       checksum CHAR(64) NOT NULL,
       PRIMARY KEY (filename)
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`
  );

  const [rows] = await connection.query(`SELECT filename, checksum FROM ${BOOKKEEPING_TABLE}`);
  const recorded = new Map(
    (rows as { filename: string; checksum: string }[]).map((row) => [row.filename, row.checksum])
  );

  const result: MigrationResult = { applied: [], skipped: [] };
  for (const file of files) {
    const previous = recorded.get(file.filename);
    if (previous !== undefined) {
      if (previous !== file.checksum) {
        throw new Error(
          `${file.filename} was changed after it was applied. Do not edit applied migrations; add a new file instead.`
        );
      }
      result.skipped.push(file.filename);
      continue;
    }
    log(`Applying ${file.filename}`);
    await connection.query(file.sql);
    await connection.execute(
      `INSERT INTO ${BOOKKEEPING_TABLE} (filename, applied_at, checksum) VALUES (?, UTC_TIMESTAMP(), ?)`,
      [file.filename, file.checksum]
    );
    result.applied.push(file.filename);
  }
  return result;
}
