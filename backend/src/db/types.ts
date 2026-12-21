export type SqlParam = string | number;

// The only database surface the API code sees. Tests pass a fake.
export interface Db {
  query<T>(sql: string, params?: readonly SqlParam[]): Promise<T[]>;
}
