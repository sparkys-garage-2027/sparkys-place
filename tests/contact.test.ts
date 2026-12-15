import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test, type TestContext } from 'node:test';
import api from '../api/site';
import { primary, primaryProject } from '../src/lib/hosting';
import { privateStore } from '../src/server/vercel-store';
import { fixtures } from './support';

const form = { name: 'Visitor fixture', email: 'fixture@example.org', message: 'Directions fixture' };

function production(t: TestContext) {
  const { store, keys, code } = fixtures();
  const env: NodeJS.ProcessEnv = {
    VERCEL_ENV: 'production',
    VERCEL_PROJECT_ID: primaryProject,
    SPARKYS_SECRET: keys.secret,
    SPARKYS_SETUP_HASH: keys.setupHash,
    BLOB_READ_WRITE_TOKEN: 'fixture',
  };
  t.mock.property(process, 'env', env);
  for (const method of ['read', 'write', 'list', 'remove'] as const)
    t.mock.method(privateStore, method, store[method]);
  const logs: unknown[][] = [];
  const notices: Request[] = [];
  t.mock.method(console, 'error', (...args: unknown[]) => logs.push(args));
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    notices.push(new Request(url, options));
    return new Response('private provider error', { status: 503 });
  });
  const client = randomUUID();
  const send = (action: string, body?: unknown, cookie = '') =>
    api.fetch(
      new Request(primary + '/api/site/?action=' + action, {
        method: body ? 'POST' : 'GET',
        headers: {
          origin: primary,
          'content-type': 'application/json',
          'x-vercel-forwarded-for': client,
          cookie,
        },
        body: JSON.stringify(body),
      }),
    );
  return { env, code, store, logs, notices, send };
}

test('only explicit previews show the sample calendar when production cannot run', async (t) => {
  const { env, store, notices, send } = production(t);
  for (const field of Object.keys(env)) {
    const value = env[field];
    delete env[field];
    const response = await send('calendar');
    assert.equal(response.status, 503, field);
    assert.match(response.headers.get('cache-control')!, /no-store/);
    assert.equal('series' in (await response.json()), false);
    assert.equal((await send('feed')).status, 503);
    assert.equal((await send('contact', form)).status, 503);
    env[field] = value;
  }
  env.VERCEL_PROJECT_ID = 'another-project';
  assert.equal((await send('session')).status, 503);
  env.VERCEL_ENV = 'preview';
  assert.equal((await send('calendar')).status, 200);
  assert.deepEqual(await (await send('session')).json(), { provider: 'preview', signedIn: false });
  assert.equal((await send('contact', form)).status, 403);
  assert.equal(store.files.size, 0);
  assert.equal(notices.length, 0);
});

test('staff can check alert configuration and provider failures never disclose details or lose a contact', async (t) => {
  const { env, code, store, notices, logs, send } = production(t);
  const setup = await send('setup', { code, password: randomUUID() });
  const cookie = setup.headers.get('set-cookie')!.split(';')[0]!;
  const configured = async () => (await (await send('editor', undefined, cookie)).json()).noticeConfigured;
  assert.equal(await configured(), false);
  assert.equal((await send('editor')).status, 401);
  assert.equal((await send('contact', form)).status, 201);
  assert.deepEqual(logs, []);
  env.CONTACT_FROM = 'alerts@example.org';
  assert.equal(await configured(), false);
  assert.equal((await send('contact', form)).status, 201);
  assert.deepEqual(logs, [['Staff notice configuration incomplete.']]);
  assert.equal(notices.length, 0);
  env.RESEND_API_KEY = 'fixture-key';
  assert.equal(await configured(), true);
  for (const action of ['calendar', 'session'])
    assert.equal('noticeConfigured' in (await (await send(action)).json()), false);
  for (const [url, expected] of [
    ['https://sparkys-place.com/', 'https://sparkys-place.com'],
    ['https://sparkys-place.com@other.example', primary],
  ] as const) {
    env.PUBLIC_SITE_URL = url;
    const response = await send('contact', form);
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { ok: true });
    const notice = notices.at(-1)!;
    assert.equal(notice.url, 'https://api.resend.com/emails');
    const payload = await notice.json();
    assert.equal(payload.to, 'sparky@sparkys-place.com');
    assert.ok(payload.text.includes(expected + '/admin/'));
    for (const value of Object.values(form)) assert.equal(JSON.stringify(payload).includes(value), false);
    assert.deepEqual(logs.at(-1), ['Staff notice failed. The message is safe in the inbox.']);
  }
  assert.equal(notices.length, 2);
  assert.equal((await store.list('messages/')).length, 4);
});

test('a storage failure returns an error without sending a notification', async (t) => {
  const { env, notices, logs, send } = production(t);
  env.CONTACT_FROM = 'alerts@example.org';
  env.RESEND_API_KEY = 'fixture-key';
  t.mock.method(privateStore, 'write', async () => {
    throw new Error('private storage error');
  });
  const response = await send('contact', form);
  assert.equal(response.status, 503);
  assert.deepEqual(logs, [['Site service failed.']]);
  assert.equal(notices.length, 0);
});

test('native form errors return to safe contact options without reflecting a draft or changing JSON errors', async (t) => {
  const { env, store, notices, send } = production(t);
  const post = (origin = primary) =>
    api.fetch(
      new Request(primary + '/api/site/?action=contact', {
        method: 'POST',
        headers: { origin, accept: 'text/html, application/xhtml+xml' },
        body: new URLSearchParams({ ...form, message: '   ' }),
      }),
    );
  const expectHelp = (res: Response) => {
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/contact/#delivery-help');
    assert.match(res.headers.get('cache-control')!, /no-store/);
    assert.equal(res.body, null);
  };
  expectHelp(await post());
  assert.equal((await post('https://other.example')).status, 403);
  assert.equal((await send('contact', { ...form, message: '' })).status, 400);
  delete env.BLOB_READ_WRITE_TOKEN;
  expectHelp(await post());
  assert.equal(store.files.size, 0);
  assert.equal(notices.length, 0);
});
