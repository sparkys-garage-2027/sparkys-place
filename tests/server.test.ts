import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { maxFile, type Editable } from '../src/lib/model';
import { expand, saturday, initialSchedule, openNA } from '../src/lib/schedule';
import { decrypt, digest } from '../src/server/auth';
import { previewResponse, service } from '../src/server/service';
import { fixtures } from './support';

// Exercise the same Web Request handler as production, with a fresh store per test.
const origin = 'https://place.example';
let client = 0;
function harness() {
  const { store, keys, code } = fixtures();
  const password = randomUUID();
  const ip = '192.0.2.' + ++client;
  let notices = 0;
  const env = {
    store,
    keys,
    sendNotice: async () => {
      notices++;
    },
  };
  const send = (action: string, options: RequestInit = {}) => {
    const headers = new Headers(options.headers);
    headers.set('x-vercel-forwarded-for', ip);
    return service(new Request(origin + '/api/site?action=' + action, { ...options, headers }), env);
  };
  const get = (action: string, cookie = '') => send(action, { headers: { cookie } });
  const post = (action: string, body: unknown, cookie = '') =>
    send(action, {
      method: 'POST',
      headers: { origin, cookie, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  const setup = async () => sessionCookie(await post('setup', { code, password }));
  return { get, post, send, setup, code, keys, store, password, notices: () => notices };
}
function sessionCookie(res: Response) {
  assert.equal(res.status, 200);
  const header = res.headers.get('set-cookie');
  assert.ok(header);
  for (const flag of ['Path=/', 'HttpOnly', 'Secure', 'SameSite=Strict', 'Max-Age=28800'])
    assert.ok(header.includes(flag));
  return header.split(';')[0]!;
}

test('only the owner can initialize once, sign in, rotate a password and sign out', async () => {
  const { get, post, setup, store, password, code } = harness();
  assert.deepEqual(await (await get('session')).json(), { provider: 'owner', signedIn: false, setup: true });
  assert.equal((await post('setup', { code: 'wrong', password })).status, 401);
  assert.equal((await post('setup', { code, password: 'too short' })).status, 401);
  assert.equal(store.files.size, 0);
  const cookie = await setup();
  assert.deepEqual(await (await get('session', cookie)).json(), {
    provider: 'owner',
    signedIn: true,
    setup: false,
  });
  assert.equal((await post('setup', { code, password: randomUUID() })).status, 401);
  assert.equal((await post('login', { password: randomUUID() })).status, 401);
  assert.equal((await get('editor', cookie + 'invalid')).status, 401);
  const next = randomUUID();
  assert.equal((await post('change', { password: next, current: password })).status, 401);
  assert.equal((await post('change', { password: next, current: randomUUID() }, cookie)).status, 401);
  const changed = sessionCookie(await post('change', { password: next, current: password }, cookie));
  assert.equal((await get('editor', cookie)).status, 401);
  assert.equal((await post('login', { password })).status, 401);
  assert.equal((await get('editor', changed)).status, 200);
  const login = sessionCookie(await post('login', { password: next }));
  const logout = await post('logout', {}, login);
  assert.match(logout.headers.get('set-cookie')!, /Max-Age=0/);
  assert.equal((await get('editor', logout.headers.get('set-cookie')!.split(';')[0])).status, 401);
});

test('staff cookies expire after eight hours', async (t) => {
  const { get, setup } = harness();
  const cookie = await setup();
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  t.mock.timers.tick(8 * 60 * 60 * 1000 + 1);
  assert.equal((await get('inbox', cookie)).status, 401);
});

test('public calendar and feed expose only meetings; staff operations require authorization', async () => {
  const { get, post, store } = harness();
  assert.deepEqual(await (await get('calendar')).json(), { series: initialSchedule });
  const feed = await get('feed');
  assert.match(feed.headers.get('content-type')!, /^text\/calendar/);
  assert.match(await feed.text(), /^BEGIN:VCALENDAR/);
  for (const action of ['editor', 'inbox', 'message']) assert.equal((await get(action)).status, 401);
  for (const action of ['save', 'upload', 'delete-message'])
    assert.equal((await post(action, {})).status, 401);
  assert.equal(store.files.size, 0);
});

test('mutations require the same origin and valid method even when authenticated', async () => {
  const { get, send, setup, post } = harness();
  const cookie = await setup();
  for (const metadata of [
    new Headers(),
    new Headers({ origin: 'https://other.example' }),
    new Headers({ origin, 'sec-fetch-site': 'cross-site' }),
  ]) {
    metadata.set('cookie', cookie);
    metadata.set('content-type', 'application/json');
    assert.equal(
      (
        await send('save', {
          method: 'POST',
          headers: metadata,
          body: JSON.stringify({ record: saturday, revision: null }),
        })
      ).status,
      403,
    );
  }
  assert.equal((await send('save', { method: 'PUT', headers: { origin, cookie } })).status, 405);
  assert.equal(
    (
      await send('save', {
        method: 'POST',
        headers: { origin, cookie, 'content-type': 'application/json' },
        body: 'not JSON',
      })
    ).status,
    400,
  );
  assert.equal(
    (await post('save', { record: { ...saturday, days: [8] }, revision: null }, cookie)).status,
    400,
  );
  assert.equal((await get('missing', cookie)).status, 404);
});

test('series replacement preserves exceptions, rejects stale writers and can unpublish the seeded meeting', async () => {
  const { get, post, setup } = harness();
  const cookie = await setup();
  const read = async () =>
    ((await (await get('editor', cookie)).json()).entries as Editable[]).find(
      (e) => e.record.id === saturday.id,
    )!;
  const original = await read();
  assert.equal(original.revision, null);
  const record = {
    ...original.record,
    changes: { '2026-12-26': { cancelled: true }, '2027-01-02': { startTime: '19:30' } },
  };
  assert.equal((await post('save', { record, revision: null }, cookie)).status, 200);
  assert.equal((await post('save', original, cookie)).status, 409);
  const edited = await read();
  assert.ok(edited.revision);
  const published = await (await get('calendar')).json();
  assert.deepEqual(published.series, [record, openNA]);
  assert.deepEqual(
    expand([published.series[0]], '2026-12-19', '2027-01-09').map((e) => e.startTime),
    ['20:00', '19:30', '20:00'],
  );
  const results = await Promise.all(
    ['A', 'B'].map((suffix) =>
      post(
        'save',
        {
          ...edited,
          record: { ...record, title: 'Revision ' + suffix, published: false },
        },
        cookie,
      ),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.deepEqual(await (await get('calendar')).json(), { series: [openNA] });
  assert.equal((await read()).record.published, false);
});

test('contacts are encrypted, expire in 30 days and can only be read or removed by staff', async () => {
  const { get, post, setup, store, keys, notices } = harness();
  const form = {
    name: 'Test visitor',
    email: 'test@example.org',
    phone: '555-0101',
    message: 'SAMPLE REQUEST FOR DIRECTIONS',
  };
  assert.equal((await post('contact', { ...form, email: 'invalid' })).status, 400);
  assert.equal((await post('contact', { ...form, company: 'honeypot' })).status, 200);
  assert.equal(store.files.size, 0);
  const sent = await post('contact', form);
  assert.equal(sent.status, 201);
  assert.deepEqual(await sent.json(), { ok: true });
  assert.equal(notices(), 1);
  const cookie = await setup();
  const inbox = await get('inbox', cookie);
  assert.match(inbox.headers.get('cache-control')!, /no-store/);
  const { ids } = await inbox.json();
  assert.equal(ids.length, 1);
  const id = ids[0];
  const key = 'messages/' + id + '.bin';
  const file = store.files.get(key)!;
  assert.equal(file.ttlDays, 30);
  for (const field of Object.values(form)) assert.equal(Buffer.from(file.bytes).includes(field), false);
  assert.throws(() => decrypt(keys, key + 'other', file.bytes));
  const damaged = Uint8Array.from(file.bytes);
  damaged[0] = damaged[0]! ^ 1;
  assert.throws(() => decrypt(keys, key, damaged));
  const query = 'message&id=' + id;
  assert.equal((await get(query)).status, 401);
  const message = await get(query, cookie);
  assert.match(message.headers.get('cache-control')!, /no-store/);
  const data = await message.json();
  assert.deepEqual(data, { ...form, id, created: new Date(data.created).toISOString() });
  assert.equal((await post('delete-message', { id })).status, 401);
  assert.equal((await post('delete-message', { id }, cookie)).status, 200);
  assert.equal((await get(query, cookie)).status, 404);
  assert.deepEqual(await (await get('inbox', cookie)).json(), { ids: [] });
});

test('upload validates size, signature and MIME type, then serves a single public flyer by hash', async () => {
  const { get, send, setup, store } = harness();
  const cookie = await setup();
  const upload = (body: Uint8Array, type: string, length?: number, reviewed = true) =>
    send('upload', {
      method: 'POST',
      headers: {
        origin,
        cookie,
        'content-type': type,
        ...(reviewed ? { 'x-flyer-reviewed': 'yes' } : {}),
        ...(length ? { 'content-length': String(length) } : {}),
      },
      body: new Uint8Array(body),
    });
  const bytes = await readFile(new URL('../public/flyers/saturday.pdf', import.meta.url));
  assert.equal((await upload(bytes, 'application/pdf', undefined, false)).status, 400);
  assert.equal((await upload(bytes, 'image/png')).status, 415);
  assert.equal((await upload(new Uint8Array(32), 'application/pdf')).status, 415);
  assert.equal((await upload(bytes, 'application/pdf', maxFile + 1)).status, 413);
  const huge = new Uint8Array(maxFile + 1);
  huge.set(bytes);
  assert.ok([413, 415].includes((await upload(huge, 'application/pdf')).status));
  const filename = digest(bytes) + '.pdf';
  const query = 'flyer&file=' + filename;
  assert.equal((await get('flyer&file=owner.bin')).status, 400);
  assert.equal((await get(query)).status, 404);
  for (let i = 0; i < 2; i++) {
    const res = await upload(bytes, 'application/pdf');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { path: '/api/site?action=' + query });
  }
  assert.deepEqual(await store.list('flyers/'), ['flyers/' + filename]);
  const image = await get(query);
  assert.equal(image.headers.get('content-type'), 'application/pdf');
  assert.equal(image.headers.get('x-content-type-options'), 'nosniff');
  assert.match(image.headers.get('content-security-policy')!, /sandbox/);
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), bytes);
});

test('standalone Netlify role grants calendar-only access', async () => {
  const { store } = fixtures();
  const req = (action: string, allowed: boolean) =>
    service(new Request(origin + '/api/site?action=' + action), { store, identity: async () => allowed });
  assert.equal((await req('editor', false)).status, 401);
  assert.equal((await req('editor', true)).status, 200);
  assert.deepEqual(await (await req('session', true)).json(), { provider: 'netlify', signedIn: true });
  assert.notEqual((await req('inbox', true)).status, 200);
});

test('preview serves public dates and blocks mutations and private reads', async () => {
  const preview = (action: string, method = 'GET') =>
    previewResponse(new Request(origin + '/api/site?action=' + action, { method }));
  assert.deepEqual(await preview('calendar').json(), { series: initialSchedule });
  assert.deepEqual(await preview('session').json(), { provider: 'preview', signedIn: false });
  assert.equal(preview('editor').status, 401);
  assert.equal(preview('inbox').status, 401);
  for (const action of ['save', 'contact', 'setup', 'upload'])
    assert.equal(preview(action, 'POST').status, 403);
});

test('a message stops being visible at 30 days even while provider deletion is pending', async (t) => {
  const { get, post, setup, store } = harness();
  const now = Date.now();
  t.mock.timers.enable({ apis: ['Date'], now });
  const form = { name: 'Visitor', email: 'example@example.org', message: 'Directions' };
  assert.equal((await post('contact', form)).status, 201);
  t.mock.timers.setTime(now + 30 * 86_400_000 - 1);
  const cookie = await setup();
  const inbox = async () => (await (await get('inbox', cookie)).json()).ids as string[];
  const [id] = await inbox();
  assert.ok(id);
  const read = () => get('message&id=' + id, cookie);
  assert.equal((await read()).status, 200);
  t.mock.timers.tick(1);
  assert.deepEqual(await inbox(), []);
  assert.equal((await read()).status, 404);
  assert.equal(store.files.has('messages/' + id + '.bin'), true);
  assert.equal((await post('delete-message', { id }, cookie)).status, 200);
  assert.deepEqual(await store.list('messages/'), []);
});

test('Staff can hide both NA weekdays without removing Saturday or restoring them after a refresh', async () => {
  const { get, post, setup } = harness();
  const cookie = await setup();
  assert.equal(
    (await post('save', { record: { ...openNA, published: false }, revision: null }, cookie)).status,
    200,
  );
  assert.deepEqual(await (await get('calendar')).json(), { series: [saturday] });
  assert.doesNotMatch(await (await get('feed')).text(), /SUMMARY:Open NA Meeting/);
  assert.deepEqual(await (await get('calendar')).json(), { series: [saturday] });
});
