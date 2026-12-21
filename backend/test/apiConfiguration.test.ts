import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? sourceFiles(full) : [full];
  });
}

const apiFiles = sourceFiles(path.resolve(__dirname, '..', 'src'));

describe('API configuration code', () => {
  it('never reads or names the migration or test connection', () => {
    expect(apiFiles.length).toBeGreaterThan(10);
    for (const file of apiFiles) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).not.toContain('MIGRATION_DATABASE_URL');
      expect(text, file).not.toContain('TEST_DATABASE_URL');
    }
  });

  it('reads DATABASE_URL in one place only', () => {
    const readers = apiFiles.filter((file) => readFileSync(file, 'utf8').includes('env.DATABASE_URL'));
    expect(readers.map((file) => path.basename(file))).toEqual(['database.ts']);
  });
});
