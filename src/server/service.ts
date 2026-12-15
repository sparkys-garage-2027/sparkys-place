import { randomUUID } from 'node:crypto';
import { retiredFlyer } from './retired.js';
import { initialSchedule, type Series } from '../lib/schedule.js';
import {
  fileType,
  fileName,
  saveSchema,
  messageSchema,
  mediaTypes,
  maxFile,
  type Message,
} from '../lib/model.js';
import {
  authenticate,
  expired,
  logout,
  session,
  needsSetup,
  encrypt,
  decrypt,
  digest,
  type Keys,
} from './auth.js';
import { readSchedule, keyFor, encode, storedSeries, legacyNAId, type Bucket } from './storage.js';
import { feed } from '../lib/calendar-file.js';

interface Runtime {
  store: Bucket;
  keys?: Keys;
  // Access on a standalone Netlify deployment is checked with Identity in the adapter.
  identity?: () => Promise<boolean>;
  sendNotice?: () => Promise<void>;
}
const noCache = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  Response.json(data, { status, headers: { ...noCache, ...extra } });
const fail = (status: number, error: string) => json({ error }, status);
const blocked = () => fail(401, 'Sign in to manage Sparky’s Place.');
const stale = () =>
  fail(
    409,
    'Someone else saved this meeting. Reload the calendar and review their changes before saving again.',
  );
const bad = () => fail(400, 'Please check the details and try again.');
export const unavailable = () =>
  fail(503, 'This service is temporarily unavailable. Please try again or call Sparky’s Place.');

const limits = new Map<string, { count: number; until: number }>();
// Best-effort, per-instance throttle. Also bound request sizes and validate user input on every request.
function tooOften(req: Request, action: string) {
  const now = Date.now();
  const ip =
    req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-nf-client-connection-ip') || 'local';
  const key = (action === 'contact' ? 'contact' : 'signin') + digest(ip);
  const current = limits.get(key);
  if (!current || current.until <= now) {
    if (limits.size >= 3000) limits.clear();
    limits.set(key, { count: 1, until: now + 60000 });
    return false;
  }
  current.count++;
  return current.count > (action === 'contact' ? 5 : 12);
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin || req.headers.get('sec-fetch-site') === 'cross-site') return false;
  return origin === new URL(req.url).origin;
}
// A native form navigates away from Contact. Give the visitor a way to retry
// without putting a name, address or message in the URL or the response.
export function contactFallback(req: Request, response: Response) {
  if (
    [400, 413, 429, 503, 502, 504, 500].includes(response.status) &&
    req.method === 'POST' &&
    new URL(req.url).searchParams.get('action') === 'contact' &&
    req.headers.get('content-type')?.split(';')[0]?.trim() === 'application/x-www-form-urlencoded' &&
    req.headers.get('accept')?.includes('text/html') &&
    sameOrigin(req)
  ) {
    return new Response(null, { status: 303, headers: { ...noCache, location: '/contact/#delivery-help' } });
  }
  return response;
}
async function readBody(req: Request) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) return;
  const raw = await req.text();
  if (raw.length > 256 * 1024) return;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed))
      return parsed as Record<string, unknown>;
  } catch {
    /* handled as 400 */
  }
}
function published(series: Series[]) {
  return json({ series }, 200, {
    'Vercel-CDN-Cache-Control': 'public, s-maxage=30',
    'Netlify-CDN-Cache-Control': 'public, s-maxage=30',
  });
}
function calendar(series: Series[], method: string) {
  return new Response(method === 'HEAD' ? null : feed(series), {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'attachment; filename="sparkys-place.ics"',
      'cache-control': 'public, max-age=60',
    },
  });
}
export function previewResponse(req: Request) {
  const op = new URL(req.url).searchParams.get('action');
  if (req.method !== 'GET' && !(req.method === 'HEAD' && op === 'feed'))
    return fail(403, 'The public preview does not accept changes.');
  if (op === 'calendar') return published(initialSchedule);
  if (op === 'feed') return calendar(initialSchedule, req.method);
  if (op === 'session') return json({ provider: 'preview', signedIn: false });
  return blocked();
}
const flyerPrefix = '/api/site?action=flyer&file=';
function uploadedFlyers(record: Series) {
  const files = new Set<string>();
  for (const details of [record, ...Object.values(record.changes)])
    if ('flyer' in details && details.flyer?.startsWith(flyerPrefix))
      files.add(details.flyer.slice(flyerPrefix.length));
  return files;
}
async function verifiedFlyer(file: string, store: Bucket) {
  if (retiredFlyer(file)) return null;
  const result = await store.read('flyers/' + file);
  if (!result) return null;
  const type = fileType(result.bytes);
  if (!type || file !== digest(result.bytes) + '.' + type) throw Error('Invalid stored flyer');
  return { bytes: result.bytes, type };
}
async function readFlyer(file: string, store: Bucket) {
  if (!fileName.test(file)) return bad();
  const result = await verifiedFlyer(file, store);
  if (!result) return fail(404, 'This flyer is no longer available.');
  const { bytes, type } = result;
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': mediaTypes[type]!,
      'Content-Disposition': 'inline; filename="meeting-flyer.' + type + '"',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
const retentionDays = 30;
const messageId = /^\d{13}-[a-f0-9-]{36}$/;
const msgKey = (id: string) => 'messages/' + id + '.bin';
// Blob may delete after the UTC day boundary. Stop serving messages at their exact lifetime.
function currentMessage(id: string) {
  return Number(id.slice(0, 13)) > Date.now() - retentionDays * 86_400_000;
}
async function contact(input: Record<string, unknown>, env: Runtime) {
  if (!env.keys) return unavailable();
  if (input.company) return json({ ok: true });
  const { company, ...values } = input;
  const details = messageSchema.safeParse(values);
  if (!details.success) return bad();
  const created = new Date();
  const id = created.getTime() + '-' + randomUUID();
  const data: Message = { ...details.data, id, created: created.toISOString() };
  const key = msgKey(id);
  if (!(await env.store.write(key, encrypt(env.keys, key, data), null, retentionDays))) return unavailable();
  // An optional notification contains no personal details. The encrypted inbox is authoritative.
  try {
    await env.sendNotice?.();
  } catch {
    console.error('Staff notice failed. The message is safe in the inbox.');
  }
  return json({ ok: true }, 201);
}
async function handle(req: Request, env: Runtime): Promise<Response> {
  const { store, keys, identity } = env;
  const url = new URL(req.url);
  const op = url.searchParams.get('action') || 'calendar';
  const params = url.searchParams;
  const isGet = req.method === 'GET' || (req.method === 'HEAD' && op === 'feed');
  if (!isGet && req.method !== 'POST') return fail(405, 'Unsupported method.');
  if (!isGet && !sameOrigin(req)) return fail(403, 'Please submit from the same site.');
  if (isGet) {
    if (op === 'calendar' || op === 'feed') {
      const { entries, unreadable } = await readSchedule(store);
      const records = entries.map((x) => x.record).filter((r) => r.published);
      // Never tell subscribers to clear their calendars if no live data is verifiable.
      if (unreadable.length && !records.length) return unavailable();
      return op === 'calendar' ? published(records) : calendar(records, req.method);
    }
    if (op === 'flyer') return await readFlyer(params.get('file') || '', store);
    if (op === 'session') {
      if (identity) return json({ provider: 'netlify', signedIn: await identity() });
      if (!keys) return unavailable();
      const signedIn = await session(store, keys, req);
      return json({ provider: 'owner', signedIn, setup: !signedIn && (await needsSetup(store)) });
    }
  } else {
    if (Number(req.headers.get('content-length')) > (op === 'upload' ? maxFile : 262144))
      return fail(413, 'The upload is too large.');
    if (op === 'logout') {
      if (keys && !identity) await logout(store, keys, req);
      return json({ ok: true }, 200, { 'Set-Cookie': expired });
    }
    if (['contact', 'setup', 'login', 'change'].includes(op) && tooOften(req, op))
      return fail(429, 'Please wait one minute and try again.');
    if (op === 'contact' || op === 'setup' || op === 'login' || op === 'change') {
      if (!keys || identity) return blocked();
      if (
        op === 'contact' &&
        req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')
      ) {
        const raw = await req.text();
        if (raw.length > 65536) return bad();
        const result = await contact(Object.fromEntries(new URLSearchParams(raw)), env);
        return result.ok
          ? new Response(null, { status: 303, headers: { ...noCache, location: '/contact/sent/' } })
          : result;
      }
      const body = await readBody(req);
      if (!body) return bad();
      if (op === 'contact') return contact(body, env);
      const value = await authenticate(store, keys, op, body, req);
      return value
        ? json({ ok: true }, 200, { 'Set-Cookie': value })
        : fail(401, 'The details did not match. Check them and try again.');
    }
  }
  const allowed = identity ? await identity() : keys && (await session(store, keys, req));
  if (!allowed) return blocked();
  if (isGet) {
    if (op === 'editor' || op === 'backup') {
      const { entries, unreadable } = await readSchedule(store);
      if (op === 'editor') return json({ entries, unreadable, noticeConfigured: !!env.sendNotice });
      // Recheck at download time, even if the editor was complete when opened.
      if (unreadable.length)
        return fail(409, 'Backup paused. Select Calendar to see which meeting files need repair.');
      return json({ series: entries.map(({ record }) => record) });
    }
    if (op === 'inbox' && keys) {
      const ids = (await store.list('messages/'))
        .filter((key) => key.endsWith('.bin'))
        .map((key) => key.slice('messages/'.length, -4))
        .filter((id) => messageId.test(id) && currentMessage(id))
        .sort()
        .reverse();
      return json({ ids });
    }
    if (op === 'message' && keys) {
      const id = params.get('id') || '';
      if (!messageId.test(id)) return bad();
      if (!currentMessage(id)) return fail(404, 'Message not found.');
      const data = await store.read(msgKey(id));
      return data ? json(decrypt<Message>(keys, msgKey(id), data.bytes)) : fail(404, 'Message not found.');
    }
  } else {
    if (op === 'upload') {
      const bytes = new Uint8Array(await req.arrayBuffer());
      const type = fileType(bytes);
      if (!type || mediaTypes[type] !== req.headers.get('content-type'))
        return fail(415, 'Choose a PDF, JPG, PNG or WebP file up to 4 MB.');
      if (req.headers.get('x-flyer-reviewed') !== 'yes')
        return fail(400, 'Review this flyer before publishing it.');
      const name = digest(bytes) + '.' + type;
      if (retiredFlyer(name))
        return fail(400, 'This flyer was retired. Choose new artwork or publish the event without a flyer.');
      const key = 'flyers/' + name;
      // Duplicate uploads are safe only if the previously stored file is intact.
      if (!(await store.write(key, bytes, null)) && !(await verifiedFlyer(name, store))) return unavailable();
      return json({ path: flyerPrefix + name });
    }
    const body = await readBody(req);
    if (!body) return bad();
    if (op === 'delete-message' && keys) {
      const id = body.id;
      if (typeof id !== 'string' || !messageId.test(id)) return bad();
      await store.remove(msgKey(id));
      return json({ ok: true });
    }
    if (op === 'save') {
      const parsed = saveSchema.safeParse(body);
      if (!parsed.success) return fail(400, parsed.error.issues[0]?.message || 'Check meeting details.');
      const { record, revision } = parsed.data;
      if (record.id === legacyNAId) return stale();
      const data = encode(record);
      if (data.byteLength > 250000) return fail(413, 'Too many changes. Start a new series.');
      const key = keyFor(record.id);
      // A damaged record is for recovery, never a target for an ordinary edit.
      let previous: Series | null = null;
      if (revision) {
        const existing = await store.read(key);
        if (existing?.revision !== revision) return stale();
        previous = storedSeries(key, existing.bytes);
        if (!previous) return fail(409, 'This meeting needs repair. Select Calendar to review the file.');
      }
      // Check newly public uploads once, even for recurring meetings with many exceptions.
      // Always allow unpublishing a record with a missing file.
      if (record.published) {
        const files = uploadedFlyers(record);
        if (files.size && previous?.published)
          for (const name of uploadedFlyers(previous)) files.delete(name);
        for (const name of files)
          if (!(await verifiedFlyer(name, store)))
            return fail(400, 'A flyer is missing. Upload it again or remove it before publishing.');
      }
      const saved = await store.write(key, data, revision);
      return saved ? json({ ok: true }) : stale();
    }
  }
  return fail(404, 'Not found.');
}
export async function service(req: Request, env: Runtime) {
  try {
    return contactFallback(req, await handle(req, env));
  } catch {
    console.error('Site service failed.');
    return contactFallback(req, unavailable());
  }
}
