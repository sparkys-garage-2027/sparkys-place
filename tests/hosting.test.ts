import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { primary } from '../src/lib/hosting';
import netlify from '../netlify/functions/site.mts';

test('Legacy calendar query is handled before the homepage and uses the subscription feed', () => {
  const { redirects, rewrites } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const legacy = redirects.find((r: { source: string }) => r.source === '/');
  assert.deepEqual(legacy.has, [{ type: 'query', key: 'ical', value: '1' }]);
  assert.equal(legacy.destination, '/events/calendar.ics');
  assert.ok(
    rewrites.some(
      (r: { source: string; destination: string }) =>
        r.source === legacy.destination && r.destination.includes('action=feed'),
    ),
  );
});
test('Netlify sends public traffic directly to the canonical Vercel endpoint and strips credentials', async (t) => {
  const seen: Request[] = [];
  const standalone = process.env.SPARKYS_NETLIFY_STANDALONE;
  t.after(() => {
    if (standalone === undefined) delete process.env.SPARKYS_NETLIFY_STANDALONE;
    else process.env.SPARKYS_NETLIFY_STANDALONE = standalone;
  });
  const runtime = { deploy: { context: 'production' } };
  delete process.env.SPARKYS_NETLIFY_STANDALONE;
  t.mock.method(globalThis, 'fetch', async (url: URL, opts: RequestInit) => {
    seen.push(new Request(url, opts));
    return Response.json({ ok: true }, { headers: { 'set-cookie': 'untrusted=value' } });
  });
  const base = 'https://mirror.example';
  const send = (action: string, opts: RequestInit = {}) =>
    netlify(new Request(base + '/api/site?action=' + action, opts), runtime);
  const data = await send('calendar', { headers: { cookie: 'private=value' } });
  assert.equal(data.status, 200);
  assert.equal(seen[0]?.url, primary + '/api/site/?action=calendar');
  assert.equal(seen[0]?.headers.has('cookie'), false);
  assert.equal(data.headers.has('set-cookie'), false);
  assert.equal((await send('editor')).status, 403);
  assert.equal((await send('inbox')).status, 403);
  assert.equal(seen.length, 1);
  const form = { method: 'POST', headers: { origin: base }, body: new URLSearchParams({ name: 'Visitor' }) };
  const result = await send('contact', form);
  assert.equal(result.status, 303);
  assert.equal(result.headers.get('location'), '/contact/sent/');
  assert.deepEqual(await seen[1]?.json(), { name: 'Visitor' });
  assert.equal(seen[1]?.headers.get('origin'), primary);
  await netlify(new Request(base + '/events/calendar.ics'), runtime);
  assert.equal(seen[2]?.url, primary + '/api/site/?action=feed');
  runtime.deploy.context = 'deploy-preview';
  assert.equal((await send('contact', form)).status, 403);
  assert.equal(seen.length, 3);
});

test('The former home and saved crest links resolve on each host', () => {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const netlify = readFileSync('netlify.toml', 'utf8');
  for (const route of [
    '/home-2/',
    '/wp-content/uploads/2026/05/sparkysplace.png',
    '/wp-content/uploads/2026/05/logo.png',
  ]) {
    const target = route === '/home-2/' ? '/' : '/images/sparkys-place.png';
    const redirect = config.redirects.find((r: { source: string }) => r.source === route);
    assert.equal(redirect.destination, target);
    assert.equal(redirect.permanent, true);
    assert.ok(netlify.includes('from = "' + route + '"\n  to = "' + target + '"\n  status = 301'));
  }
});
