import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function jsonFile(dir, name, fallback) {
  const path = join(dir, name);
  return {
    read() {
      try {
        return JSON.parse(readFileSync(path, 'utf8'));
      } catch (error) {
        // Solo se parte de cero si el archivo no existe; uno dañado no se sobrescribe.
        if (error.code === 'ENOENT') return structuredClone(fallback);
        throw new Error(`No se pudo leer ${path}: ${error.message}`);
      }
    },
    write(value) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(`${path}.tmp`, JSON.stringify(value, null, 1));
      renameSync(`${path}.tmp`, path);
    },
  };
}
