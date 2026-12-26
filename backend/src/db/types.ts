export type SqlParam = string | number | Buffer | null;

// The only database surface the API code sees. Tests pass a fake.
export interface Db {
  query<T>(sql: string, params?: readonly SqlParam[]): Promise<T[]>;
}

export interface WriteResult {
  insertId: number;
  affectedRows: number;
}

export interface Tx extends Db {
  execute(sql: string, params?: readonly SqlParam[]): Promise<WriteResult>;
}

// The accounts connection (kb_auth): reads, writes and transactions.
export interface AuthDb extends Tx {
  transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T>;
}
