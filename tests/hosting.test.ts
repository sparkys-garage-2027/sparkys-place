import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { primary } from '../src/lib/hosting';
import netlify from '../netlify/functions/site.mts';

test('Both hosts handle iCal and Outlook before ordinary page redirects or rewrites', () => {
  const { redirects, rewrites } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const mirror = readFileSync('netlify.toml', 'utf8');
  const feed = '/events/calendar.ics';
  for (const source of ['/', '/events/', '/events/list/', '/events/month/']) {
    for (const key of ['ical', 'outlook-ical']) {
      const rule = redirects.find(
        (r: { source: string; has?: { key: string }[] }) =>
          r.source === source && (!r.has || r.has[0]?.key === key),
      );
      assert.deepEqual(rule, {
        source,
        has: [{ type: 'query', key, value: '1' }],
        destination: feed,
        permanent: false,
      });
      const expected =
        'from = "' +
        source +
        '"\n  query = {' +
        key +
        ' = "1"}\n  to = "/api/site?action=feed"\n  status = 302\n  force = true';
      const query = mirror.indexOf(expected);
      const general = mirror.indexOf('from = "' + source + '"\n  to =');
      assert.ok(query !== -1 && (general === -1 || query < general), source + ' ' + key);
    }
  }
  assert.ok(
    rewrites.some(
      (r: { source: string; destination: string }) =>
        r.source === feed && r.destination.includes('action=feed'),
    ),
  );
});

test('Feeds and saved image sizes resolve to reviewed pages on both hosts', () => {
  const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const mirror = readFileSync('netlify.toml', 'utf8');
  for (const [source, target] of [
    ['/feed/', '/events/list/'],
    ['/comments/feed/', '/events/list/'],
    ['/organizer/messengers-of-recovery/', '/past-events/'],
    ['/venue/costa-mesa-alano-club/', '/event/lynn-house-fundraiser/'],
    ['/events/feed/', '/events/list/'],
    ['/wp-content/uploads/2026/05/Bingo-May-23-222x300.png', '/event/bingo-night/'],
    ['/wp-content/uploads/2026/06/FIRESIDE-FLYER-1-1-232x300.png', '/event/fireside-aa-meeting-14/'],
  ]) {
    const rule = redirects.find((r: { source: string }) => r.source === source);
    assert.deepEqual(rule, { source, destination: target, permanent: true });
    const block = mirror.indexOf('from = "' + source + '"\n  to = "' + target + '"\n  status = 301');
    assert.ok(
      block !== -1 && (source !== '/events/feed/' || block < mirror.indexOf('from = "/events/:period/"')),
    );
  }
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
  const headersOnly = await netlify(new Request(base + '/events/calendar.ics', { method: 'HEAD' }), runtime);
  assert.equal(headersOnly.status, 200);
  assert.equal(headersOnly.body, null);
  assert.equal(seen[3]?.method, 'HEAD');
  assert.equal(seen[3]?.url, primary + '/api/site/?action=feed');
  assert.equal((await send('inbox', { method: 'HEAD' })).status, 403);
  runtime.deploy.context = 'deploy-preview';
  assert.equal((await send('contact', form)).status, 403);
  assert.equal(seen.length, 4);
});

test('The former home and saved crest links resolve on each host', () => {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const netlify = readFileSync('netlify.toml', 'utf8');
  for (const route of [
    '/home-2/',
    '/hello-world/',
    '/wp-content/uploads/2026/05/sparkysplace.png',
    '/wp-content/uploads/2026/05/logo.png',
  ]) {
    const target = !route.startsWith('/wp-content/') ? '/' : '/images/sparkys-place.png';
    const redirect = config.redirects.find((r: { source: string }) => r.source === route);
    assert.equal(redirect.destination, target);
    assert.equal(redirect.permanent, true);
    assert.ok(netlify.includes('from = "' + route + '"\n  to = "' + target + '"\n  status = 301'));
  }
});

test('a failed native contact on the mirror offers the same help, even if the primary is unreachable', async (t) => {
  t.mock.property(process, 'env', {});
  const base = 'https://mirror.example';
  const submit = () =>
    netlify(
      new Request(base + '/api/site?action=contact', {
        method: 'POST',
        headers: { origin: base, accept: 'text/html' },
        body: new URLSearchParams({ message: '   ' }),
      }),
      { deploy: { context: 'production' } },
    );
  let offline = false;
  t.mock.method(globalThis, 'fetch', async () => {
    if (offline) throw new Error('offline');
    return new Response(null, { status: 429 });
  });
  for (offline of [false, true]) {
    const res = await submit();
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/contact/#delivery-help');
    assert.match(res.headers.get('cache-control')!, /no-store/);
  }
});

test('Hosted calendar previews always lead to current staff edits', () => {
  const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  assert.deepEqual(
    redirects.find((r: { source: string }) => r.source === '/calendar-preview.ics'),
    { source: '/calendar-preview.ics', destination: '/events/calendar.ics', permanent: false },
  );
  assert.ok(
    readFileSync('netlify.toml', 'utf8').includes(
      'from = "/calendar-preview.ics"\n  to = "/events/calendar.ics"\n  status = 302\n  force = true',
    ),
  );
});

test('Dated calendar, older archive and feed links retain the visitor intent on both hosts', () => {
  const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const mirror = readFileSync('netlify.toml', 'utf8');
  const dated = redirects.findIndex(
    (r: { source: string; has?: unknown }) => r.source.startsWith('/events/month/:year') && !r.has,
  );
  assert.equal(redirects[dated]?.destination, '/events/month/?date=:year-:month-01');
  const pages = redirects.findIndex(
    (r: { source: string; has?: unknown }) => r.source.startsWith('/events/list/page/') && !r.has,
  );
  assert.equal(redirects[pages]?.destination, '/past-events/');
  for (const path of ['/events/list/', '/events/']) {
    const rule = redirects.find(
      (r: { source: string; has?: { key: string }[] }) =>
        r.source === path && r.has?.[0]?.key === 'eventDisplay',
    );
    assert.equal(rule.destination, '/past-events/');
    assert.ok(
      mirror.includes('from = "' + path + '"\n  query = {eventDisplay = "past"}\n  to = "/past-events/"'),
    );
  }
  for (const query of ['ical', 'outlook-ical']) {
    const feed = redirects.findIndex(
      (r: { destination: string; source: string; has?: { key: string }[] }) =>
        r.source.startsWith('/events/month/:year') &&
        r.destination === '/events/calendar.ics' &&
        r.has?.[0]?.key === query,
    );
    assert.ok(feed >= 0 && feed < dated);
    assert.ok(
      mirror.includes(
        'from = "/events/month/:period/"\n  query = {' + query + ' = "1"}\n  to = "/api/site?action=feed"',
      ),
    );
  }
  assert.ok(mirror.includes('from = "/events/month/:period/"\n  to = "/events/month/?period=:period"'));
  assert.ok(mirror.includes('from = "/events/list/page/:page/"\n  to = "/past-events/"'));
});

test('Every legacy Netlify calendar subscription goes straight to the public feed', () => {
  const rules = readFileSync('netlify.toml', 'utf8').split('[[redirects]]');
  const paths = [
    '/',
    '/events/',
    '/events/list/',
    '/events/month/',
    '/events/day/',
    '/events/today/',
    '/events/:period/',
    '/events/month/:period/',
    '/events/list/page/:page/',
  ];
  for (const path of paths) {
    for (const param of ['ical', 'outlook-ical']) {
      const expected = 'from = "' + path + '"\n  query = {' + param + ' = "1"}';
      const matches = rules.filter((rule) => rule.includes(expected));
      assert.equal(matches.length, 1, expected);
      assert.ok(
        matches[0]?.includes('to = "/api/site?action=feed"\n  status = 302\n  force = true'),
        expected,
      );
    }
  }
});

test('Public checks accept only this project’s mirror alias and exact deploy permalinks', async () => {
  const { isMirror } = await import('../scripts/check-origin.mjs');
  const id = '0'.repeat(24);
  assert.ok(isMirror('https://sparkys-place.netlify.app'));
  assert.ok(isMirror('https://' + id + '--sparkys-place.netlify.app'));
  for (const host of [
    'https://another-project.netlify.app',
    'https://main--sparkys-place.netlify.app',
    'https://sparkys-place.netlify.app.example.org',
    'https://sparkys-place.netlify.app/path',
    'https://example.net@sparkys-place.netlify.app',
    'http://sparkys-place.netlify.app',
  ])
    assert.equal(isMirror(host), false, host);
});

test('The conventional browser icon contains the same crest as the header', () => {
  const icon = readFileSync('public/favicon.ico');
  assert.equal(icon.readUInt16LE(0), 0);
  assert.equal(icon.readUInt16LE(2), 1);
  assert.equal(icon.readUInt16LE(4), 1);
  assert.equal(icon[6], 192);
  assert.equal(icon[7], 192);
  assert.equal(icon.readUInt32LE(14), icon.length - 22);
  assert.deepEqual(icon.subarray(icon.readUInt32LE(18)), readFileSync('public/images/crest.png'));
});

test('Domain release checks require an explicitly selected official host', async () => {
  const { isOfficial } = await import('../scripts/check-origin.mjs');
  const apex = 'https://sparkys-place.com',
    www = 'https://www.sparkys-place.com';
  assert.ok(isOfficial(apex, apex));
  assert.ok(isOfficial(www, www));
  assert.equal(isOfficial(apex, www), false);
  assert.equal(isOfficial(apex, primary), false);
  for (const value of [
    primary,
    apex + '.invalid',
    apex + '/path',
    'https://other@sparkys-place.com',
    'http://sparkys-place.com',
  ])
    assert.equal(isOfficial(value, value), false);
});
