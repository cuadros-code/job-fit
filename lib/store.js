import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function jsonFile(dir, name, fallback, mode = 0o644) {
  const path = join(dir, name);
  return {
    read() {
      try {
        return JSON.parse(readFileSync(path, 'utf8'));
      } catch (error) {
        // Start empty only if the file doesn't exist; a damaged file is never overwritten.
        if (error.code === 'ENOENT') return structuredClone(fallback);
        throw new Error(`Could not read ${path}: ${error.message}`);
      }
    },
    write(value) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(`${path}.tmp`, JSON.stringify(value, null, 1), { mode });
      renameSync(`${path}.tmp`, path);
    },
  };
}
