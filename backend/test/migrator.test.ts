import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checksumOf, MIGRATIONS_DIR, readMigrations } from '../scripts/lib/migrator';

describe('checksumOf', () => {
  it('is a 64-character fingerprint that ignores Windows line endings', () => {
    expect(checksumOf('a\nb\n')).toMatch(/^[0-9a-f]{64}$/);
    expect(checksumOf('a\r\nb\r\n')).toBe(checksumOf('a\nb\n'));
    expect(checksumOf('a\nb\n')).not.toBe(checksumOf('a\nc\n'));
  });
});

describe('readMigrations', () => {
  it('reads only .sql files, in filename order', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'migrations-'));
    writeFileSync(path.join(dir, '0002_b.sql'), 'SELECT 2;');
    writeFileSync(path.join(dir, '0001_a.sql'), 'SELECT 1;');
    writeFileSync(path.join(dir, 'notes.txt'), 'ignore me');
    expect(readMigrations(dir).map((file) => file.filename)).toEqual(['0001_a.sql', '0002_b.sql']);
  });
});

describe('the migration files in the repository', () => {
  const files = readMigrations(MIGRATIONS_DIR);

  it('are numbered in order with no gaps', () => {
    expect(files.map((file) => file.filename)).toEqual([
      '0001_create_communities.sql',
      '0002_create_categories.sql',
      '0003_create_assistance_requests.sql',
      '0004_create_assistance_offers.sql',
      '0005_insert_initial_categories.sql',
      '0006_create_users.sql',
      '0007_create_user_profiles.sql',
      '0008_create_community_members.sql',
      '0009_create_invitations.sql',
      '0010_create_sessions.sql',
      '0011_add_request_ownership.sql',
      '0012_add_offer_ownership.sql',
      '0013_create_assistance_matches.sql',
      '0014_add_match_actors.sql',
      '0015_create_notifications.sql',
      '0016_create_profile_photos.sql'
    ]);
  });

  it('hold exactly one statement each', () => {
    for (const file of files) {
      const code = file.sql
        .split('\n')
        .filter((line) => !line.trim().startsWith('--'))
        .join('\n')
        .trim();
      expect(code.endsWith(';'), file.filename).toBe(true);
      expect(code.slice(0, -1).includes(';'), file.filename).toBe(false);
    }
  });

  it('do not create the bookkeeping table or touch other tables', () => {
    const all = files.map((file) => file.sql).join('\n');
    expect(all).not.toContain('schema_migrations');
    expect(all).not.toMatch(/\b(DROP|TRUNCATE|DELETE)\b/i);
  });

  it('keep new listings hidden by default and give offers no status', () => {
    const requests = files.find((file) => file.filename.includes('requests'))?.sql ?? '';
    const offers = files.find((file) => file.filename.includes('offers'))?.sql ?? '';
    for (const sql of [requests, offers]) {
      expect(sql).toMatch(/review_state ENUM\('pending_review', 'approved', 'rejected'\) NOT NULL DEFAULT 'pending_review'/);
    }
    const offerCode = offers.split('\n').filter((line) => !line.trim().startsWith('--')).join('\n');
    expect(offerCode).not.toMatch(/\bstatus\b/);
  });
});
