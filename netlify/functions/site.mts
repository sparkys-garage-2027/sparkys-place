import { getStore } from '@netlify/blobs';
import { getUser } from '@netlify/identity';
import type { Config, Context } from '@netlify/functions';
import { primary } from '../../src/lib/hosting';
import { contactFallback, previewResponse, service, sameOrigin, unavailable } from '../../src/server/service';
import type { Bucket } from '../../src/server/storage';

// Netlify mirrors the public calendar by default. Never proxy sign-in, sessions or staff data.
async function mirror(req: Request) {
  const url = new URL(req.url);
  const action = url.searchParams.get('action') || 'calendar';
  const kind = req.headers.get('content-type')?.split(';')[0]?.trim();
  const htmlForm = kind === 'application/x-www-form-urlencoded';
  const contact =
    action === 'contact' &&
    req.method === 'POST' &&
    sameOrigin(req) &&
    (kind === 'application/json' || htmlForm);
  const publicRead =
    (req.method === 'GET' && ['calendar', 'feed', 'flyer'].includes(action)) ||
    (req.method === 'HEAD' && action === 'feed');
  if (!contact && !publicRead) return new Response(null, { status: 403 });
  const raw = contact ? await req.text() : undefined;
  if (raw && raw.length > 65536) return new Response(null, { status: 413 });
  const input = htmlForm && contact ? JSON.stringify(Object.fromEntries(new URLSearchParams(raw))) : raw;
  const target = new URL('/api/site/', primary);
  target.searchParams.set('action', action);
  if (action === 'flyer') target.searchParams.set('file', url.searchParams.get('file') || '');
  const res = await fetch(target, {
    method: req.method,
    body: input,
    headers: contact ? { 'Content-Type': 'application/json', Origin: primary } : {},
    redirect: 'error',
  });
  if (contact && htmlForm && res.ok) {
    return new Response(null, {
      status: 303,
      headers: { location: '/contact/sent/', 'cache-control': 'private, no-store' },
    });
  }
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
  return new Response(req.method === 'HEAD' ? null : res.body, { status: res.status, headers });
}
export default async (req: Request, context: { deploy: Pick<Context['deploy'], 'context'> }) => {
  // Netlify exposes the deployment context to functions separately from its build environment.
  const current = new URL(req.url);
  if (current.pathname === '/events/calendar.ics') {
    current.search = '?action=feed';
    req = new Request(current, req);
  }
  if (context.deploy.context !== 'production') return previewResponse(req);
  if (process.env.SPARKYS_NETLIFY_STANDALONE !== '1') {
    try {
      return contactFallback(req, await mirror(req));
    } catch {
      return contactFallback(req, unavailable());
    }
  }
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
export const config: Config = { path: ['/api/site', '/events/calendar.ics'] };
