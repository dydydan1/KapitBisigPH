import { describe, expect, it } from 'vitest';
import { describeTarget, parseDatabaseUrl, toConnectionOptions } from '../src/db/databaseUrl';

describe('parseDatabaseUrl', () => {
  it('splits a URL into its parts and decodes the password', () => {
    expect(parseDatabaseUrl('mysql://api_user:p%40ss%2Fw@localhost:3307/kapitbisigph_dev')).toEqual({
      host: 'localhost',
      port: 3307,
      user: 'api_user',
      password: 'p@ss/w',
      database: 'kapitbisigph_dev'
    });
  });

  it('defaults the port to 3306', () => {
    expect(parseDatabaseUrl('mysql://u:p@127.0.0.1/db').port).toBe(3306);
  });

  it.each(['', 'not a url', 'postgres://u:p@localhost/db', 'mysql://localhost/db', 'mysql://u:p@localhost'])(
    'rejects %j without echoing it',
    (url) => {
      expect(() => parseDatabaseUrl(url)).toThrow('database URL is not valid');
    }
  );

  it('describes a target without the user or password', () => {
    const text = describeTarget(parseDatabaseUrl('mysql://secretuser:secretpass@localhost:3306/db'));
    expect(text).toBe('localhost:3306/db');
  });
});

describe('toConnectionOptions', () => {
  it('allows key retrieval only for a server on this computer', () => {
    expect(toConnectionOptions(parseDatabaseUrl('mysql://u:p@localhost/db')).allowPublicKeyRetrieval).toBe(true);
    expect(toConnectionOptions(parseDatabaseUrl('mysql://u:p@db.example.com/db')).allowPublicKeyRetrieval).toBe(false);
  });
});
