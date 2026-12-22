import { describe, expect, it } from 'vitest';
import { loadAuthConfig, loadTrustProxyHops } from '../src/config/auth';
import { checkOwnerTarget } from '../scripts/lib/guards';
import { hashPassword, verifyPassword } from '../src/services/password';

const secret = (fill: number) => Buffer.alloc(32, fill).toString('base64');
const env = {
  AUTH_DATABASE_URL: 'mysql://u:p@localhost/kapitbisigph_dev',
  APP_ORIGIN: 'http://localhost:5173',
  SESSION_SECRET: secret(1),
  INVITATION_HMAC_KEY: secret(2)
};

describe('account settings', () => {
  it('are off without a database URL', () => {
    expect(loadAuthConfig({})).toBeUndefined();
  });

  it('refuse a weak or repeated secret and a loose origin, without echoing values', () => {
    expect(loadAuthConfig(env)).toBeDefined();
    const short = Buffer.alloc(16, 3).toString('base64');
    expect(() => loadAuthConfig({ ...env, SESSION_SECRET: short })).toThrow(/^SESSION_SECRET must/);
    expect(() => loadAuthConfig({ ...env, INVITATION_HMAC_KEY: env.SESSION_SECRET })).toThrow('different');
    for (const origin of [undefined, '*', 'http://localhost:5173/', 'localhost:5173']) {
      expect(() => loadAuthConfig({ ...env, APP_ORIGIN: origin })).toThrow('APP_ORIGIN');
    }
  });

  it('trust no proxy by default', () => {
    expect(loadTrustProxyHops({})).toBe(0);
    expect(() => loadTrustProxyHops({ TRUST_PROXY_HOPS: 'true' })).toThrow();
  });

  it('keep the owner script on the local development database', () => {
    const check = (ownerUrl: string, nodeEnv?: string) => checkOwnerTarget({ ownerUrl, nodeEnv }).status;
    expect(check('mysql://o:p@localhost/kapitbisigph_dev')).toBe('ok');
    expect(check('mysql://o:p@db.example.com/kapitbisigph_dev')).toBe('refuse');
    expect(check('mysql://o:p@localhost/railway')).toBe('refuse');
    expect(check('mysql://o:p@localhost/kapitbisigph_dev', 'production')).toBe('refuse');
    expect(check('')).toBe('refuse');
  });
});

describe('passwords', () => {
  it('hash with the approved Argon2id parameters and verify', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=131072,t=2,p=1\$/);
    expect(await verifyPassword(hash, 'correct horse battery')).toBe(true);
    expect(await verifyPassword(hash, 'wrong horse battery')).toBe(false);
  });
});
