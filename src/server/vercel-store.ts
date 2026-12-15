import { get, put, list, del, BlobPreconditionFailedError } from '@vercel/blob';
import { revisionSchema } from '../lib/model.js';
import type { Bucket } from './storage.js';
export const privateStore: Bucket = {
  async read(key) {
    const result = await get(key, { access: 'private', useCache: false });
    if (!result) return null;
    if (result.statusCode !== 200 || !revisionSchema.safeParse(result.blob.etag).success)
      throw new Error('Missing Blob revision');
    return {
      bytes: new Uint8Array(await new Response(result.stream).arrayBuffer()),
      revision: result.blob.etag,
    };
  },
  async write(key, bytes, revision, ttlDays) {
    // The SDK omits ifMatch for an empty string, which would allow a blind overwrite.
    if (revision !== null && !revisionSchema.safeParse(revision).success) return false;
    try {
      // Null means a new file. A second writer must never replace an existing value silently.
      await put(key, Buffer.from(bytes), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: revision !== null,
        ifMatch: revision ?? undefined,
        ttlDays,
        contentType: 'application/octet-stream',
      });
      return true;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return false;
      if (revision === null && error instanceof Error && /already exists|allowOverwrite/i.test(error.message))
        return false;
      throw error;
    }
  },
  async list(prefix) {
    const keys: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor, limit: 500 });
      keys.push(...page.blobs.map((b) => b.pathname));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return keys;
  },
  async remove(key) {
    await del(key);
  },
};
