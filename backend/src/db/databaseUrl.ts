// Splits a mysql:// connection URL into parts. Error messages never include the
// URL, because it contains a password.

export interface DatabaseTarget {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export function parseDatabaseUrl(url: string): DatabaseTarget {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('The database URL is not valid. Expected mysql://user:password@host:port/database.');
  }
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  if (parsed.protocol !== 'mysql:' || parsed.hostname === '' || parsed.username === '' || database === '') {
    throw new Error('The database URL is not valid. Expected mysql://user:password@host:port/database.');
  }
  return {
    host: parsed.hostname.toLowerCase(),
    port: parsed.port === '' ? 3306 : Number(parsed.port),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database
  };
}

// Safe to log: no user name and no password.
export function describeTarget(target: DatabaseTarget): string {
  return `${target.host}:${target.port}/${target.database}`;
}

const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]', '::1'];

// True when the database is on this same computer.
export function isLoopbackHost(host: string): boolean {
  return LOOPBACK_HOSTS.includes(host);
}

// Connection settings shared by the API, the owner-run scripts and the tests.
// MySQL 9 logs a new account in with caching_sha2_password, which on a connection
// without TLS needs the server's RSA key. That is allowed only when the server is on
// this computer, where nothing travels over a network. A remote server must use TLS.
export function toConnectionOptions(target: DatabaseTarget) {
  return {
    host: target.host,
    port: target.port,
    user: target.user,
    password: target.password,
    database: target.database,
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: isLoopbackHost(target.host)
  };
}
