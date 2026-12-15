import { randomBytes, randomUUID } from 'node:crypto';
import { digest } from '../src/server/auth';
import type { Bucket, Stored } from '../src/server/storage';

export function fixtures(code = randomBytes(24).toString('base64url')) {
  const files = new Map<string, Stored & { ttlDays?: number }>();
  const store: Bucket & { files: typeof files } = {
    files,
    async read(key) {
      return files.get(key) ?? null;
    },
    async write(key, bytes, previous, ttlDays) {
      if ((files.get(key)?.revision ?? null) !== previous) return false;
      files.set(key, { bytes: Uint8Array.from(bytes), revision: randomUUID(), ttlDays });
      return true;
    },
    async list(prefix) {
      return [...files.keys()].filter((k) => k.startsWith(prefix));
    },
    async remove(key) {
      files.delete(key);
    },
  };
  const keys = { secret: randomBytes(32).toString('hex'), setupHash: digest(code) };
  return { store, keys, code };
}
