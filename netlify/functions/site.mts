import { getStore } from '@netlify/blobs';
import { getUser } from '@netlify/identity';
import type { Config } from '@netlify/functions';
import { primary } from '../../src/lib/hosting';
import { previewResponse, service, sameOrigin } from '../../src/server/service';
import type { Bucket } from '../../src/server/storage';

// Netlify mirrors the public calendar by default. Never proxy sign-in, sessions or staff data.
async function mirror(req: Request) {
  const url = new URL(req.url);
  const action = url.searchParams.get('action') || 'calendar';
  const contact =
    action === 'contact' &&
    req.method === 'POST' &&
    sameOrigin(req) &&
    req.headers.get('content-type')?.startsWith('application/json');
  if (!contact && (req.method !== 'GET' || !['calendar', 'feed', 'flyer'].includes(action)))
    return new Response(null, { status: 403 });
  const input = contact ? await req.text() : undefined;
  if (input && input.length > 16000) return new Response(null, { status: 413 });
  const target = new URL('/api/site', primary);
  target.searchParams.set('action', action);
  if (action === 'flyer') target.searchParams.set('file', url.searchParams.get('file') || '');
  const res = await fetch(target, {
    method: req.method,
    body: input,
    headers: contact ? { 'Content-Type': 'application/json', Origin: primary } : {},
    redirect: 'error',
  });
  const headers = new Headers();
  for (const h of [
    'content-type',
    'content-disposition',
    'content-security-policy',
    'cache-control',
    'x-content-type-options',
  ]) {
    const value = res.headers.get(h);
    if (value) headers.set(h, value);
  }
  return new Response(res.body, { status: res.status, headers });
}
export default async (req: Request) => {
  if (process.env.CONTEXT !== 'production') return previewResponse(req);
  if (process.env.SPARKYS_NETLIFY_STANDALONE !== '1') return mirror(req);
  const blobs = getStore({ name: 'place-meetings-v1', consistency: 'strong' });
  const store: Bucket = {
    async read(key) {
      const entry = await blobs.getWithMetadata(key, { type: 'arrayBuffer' });
      if (entry && !entry.etag) throw new Error('Missing file revision');
      return entry ? { bytes: new Uint8Array(entry.data), revision: entry.etag! } : null;
    },
    async list(prefix) {
      return (await blobs.list({ prefix })).blobs.map((blob) => blob.key);
    },
    async write(key, bytes, revision) {
      const conditions = revision ? { onlyIfMatch: revision } : { onlyIfNew: true };
      return (await blobs.set(key, new Uint8Array(bytes).buffer, conditions)).modified;
    },
    async remove(key) {
      await blobs.delete(key);
    },
  };
  return service(req, {
    store,
    identity: async () => !!(await getUser())?.roles?.includes('calendar-editor'),
  });
};
export const config: Config = { path: '/api/site' };
