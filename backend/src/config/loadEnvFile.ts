import { existsSync, readFileSync } from 'node:fs';

// Loads KEY=VALUE lines from a local .env file into process.env.
// Values already set in the real environment always win. Pass `allowedKeys` to
// load only the variables a process needs; other lines in the file are ignored.
// shortcut: no multi-line values or variable expansion, switch to a library if needed.
export function loadEnvFile(path = '.env', allowedKeys?: readonly string[]): void {
  if (!existsSync(path)) {
    return;
  }
  for (const rawLine of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) {
      continue;
    }
    const separator = line.indexOf('=');
    if (separator < 1) {
      continue;
    }
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (value.length >= 2 && /^(["']).*\1$/.test(value)) {
      value = value.slice(1, -1);
    }
    if (allowedKeys && !allowedKeys.includes(key)) {
      continue;
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}
