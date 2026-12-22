// Settings for accounts and sign-in. All of them or none: without AUTH_DATABASE_URL the
// auth endpoints are not mounted, and a half-configured setup stops the server.

export interface AuthSecrets {
  appOrigin: string;
  sessionSecret: string;
  invitationKey: string;
}

export interface AuthConfig extends AuthSecrets {
  databaseUrl: string;
}

function parseOrigin(value: string | undefined): string {
  let origin: string | undefined;
  try {
    origin = new URL(value ?? '').origin;
  } catch {
    origin = undefined;
  }
  if (!value || origin !== value || !/^https?:/.test(value)) {
    throw new Error('APP_ORIGIN must be an exact origin such as http://localhost:5173, with no path.');
  }
  return value;
}

// The message never includes the value.
function parseSecret(name: string, value: string | undefined): string {
  const text = value?.trim() ?? '';
  if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(text) || Buffer.from(text, 'base64').length < 32) {
    throw new Error(`${name} must be at least 32 random bytes, written in base64.`);
  }
  return text;
}

export function loadAuthConfig(env: NodeJS.ProcessEnv = process.env): AuthConfig | undefined {
  const databaseUrl = env.AUTH_DATABASE_URL?.trim();
  if (!databaseUrl) {
    return undefined;
  }
  const sessionSecret = parseSecret('SESSION_SECRET', env.SESSION_SECRET);
  const invitationKey = parseSecret('INVITATION_HMAC_KEY', env.INVITATION_HMAC_KEY);
  if (sessionSecret === invitationKey) {
    throw new Error('SESSION_SECRET and INVITATION_HMAC_KEY must be different.');
  }
  return { databaseUrl, appOrigin: parseOrigin(env.APP_ORIGIN?.trim()), sessionSecret, invitationKey };
}

// Stays 0 (proxy headers ignored) until the deployed proxy's behavior is verified.
export function loadTrustProxyHops(env: NodeJS.ProcessEnv = process.env): number {
  const value = env.TRUST_PROXY_HOPS?.trim();
  const hops = value ? Number(value) : 0;
  if (!Number.isInteger(hops) || hops < 0 || hops > 5) {
    throw new Error('TRUST_PROXY_HOPS must be a whole number from 0 to 5.');
  }
  return hops;
}
