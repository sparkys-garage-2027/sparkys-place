// Run after a matching production build and deployment. Only read public resources.
// Record paths and statuses, never response bodies, user data or session information.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { publicationIssue } from './publication.mjs';

import { isMirror, isOfficial } from './check-origin.mjs';

const primary = 'https://sparkys-place.vercel.app';
const canonical = (process.env.PUBLIC_SITE_URL || primary).replace(/\/$/, '');
assert.ok(canonical === primary || isOfficial(canonical, canonical), 'Select the verified site');
const origin = (process.env.CHECK_ORIGIN || primary).replace(/\/$/, '');
const mirror = isMirror(origin);
const branded = isOfficial(origin, canonical);
assert.ok(mirror || origin === primary || branded, 'Select a verified provider host');
const api = mirror ? '/api/site' : '/api/site/';
const hostMarker = mirror ? 'data-host="mirror"' : 'data-host="vercel"';
const rules = JSON.parse(readFileSync('vercel.json', 'utf8')).redirects;
const events = JSON.parse(readFileSync('src/data/history.json', 'utf8'));
const files = (root) =>
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => '/' + relative(root, join(f.parentPath, f.name)).split(sep).join('/'));
const published = files('dist');
assert.ok(
  published.includes('/index.html') && published.includes('/events/list/index.html'),
  'Build locally first',
);
const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
const pages = new Set(
  Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), ([, value]) => {
    const url = new URL(value);
    assert.equal(url.origin, canonical, 'Build locally with the same PUBLIC_SITE_URL');
    return url.pathname;
  }),
);
assert.equal(pages.size, 10, 'Missing canonical pages');
const assets = new Set(files('public'));
const paths = new Set([
  ...assets,
  ...published
    .filter((p) => /index\.html$|^\/(?:flyers|images)\//.test(p))
    .map((p) => p.replace(/index\.html$/, '')),
]);
const redirects = new Map();
for (const rule of rules) {
  if (rule.has || rule.source.includes(':')) continue;
  redirects.set(rule.source, rule.destination);
  paths.add(rule.source);
}
for (const entry of events) paths.add('/event/' + entry.slug + '/');
for (const p of [
  api + '?action=calendar',
  '/events/calendar.ics',
  '/robots.txt',
  '/sitemap.xml',
  '/events/2026-12/',
  '/events/2026-12-19/',
  '/events/month/2026-11/',
  '/events/month/2026-12/',
  '/events/month/2027-01/',
  '/events/list/?eventDisplay=past',
  ...[2, 3, 4, 5].map((number) => '/events/list/page/' + number + '/?eventDisplay=past'),
  '/does-not-exist-404/',
])
  paths.add(p);

async function inspect(path) {
  let current = new URL(path, origin);
  for (let step = 0; step < 5; step++) {
    assert.equal(current.origin, origin, 'Refused an external redirect');
    const response = await fetch(current, { redirect: 'manual', signal: AbortSignal.timeout(18000) });
    if ([301, 302, 307, 308].includes(response.status)) {
      await response.body?.cancel();
      const destination = response.headers.get('location');
      assert.ok(destination, 'No redirect location');
      current = new URL(destination, current);
      if (step === 0 && redirects.has(path))
        assert.equal(current.pathname, new URL(redirects.get(path), origin).pathname, 'Wrong redirect');
      continue;
    }
    assert.equal(response.status, path === '/does-not-exist-404/' ? 404 : 200, 'HTTP ' + response.status);
    assert.ok(step > 0 || !redirects.has(path), 'Missing redirect');
    const target = current.pathname,
      kind = response.headers.get('content-type') || '';
    const data = Buffer.from(await response.arrayBuffer());
    if (assets.has(target)) assert.ok(readFileSync('public' + target).equals(data), 'Source asset differs');
    else if (target.endsWith('.pdf')) {
      assert.match(kind, /^application\/pdf/i);
      assert.ok(readFileSync('dist' + target).equals(data), 'Handout differs from current build');
    } else if (target.endsWith('.avif')) {
      assert.match(kind, /^image\/avif/i);
      assert.ok(data.toString('ascii', 4, 12) === 'ftypavif' && data.length < 100000, 'Invalid crest');
    } else if (target === api) {
      assert.match(kind, /^application\/json/i);
      assert.ok(Array.isArray(JSON.parse(data.toString()).series), 'Missing public schedule');
    } else if (target.endsWith('.ics')) {
      assert.match(kind, /^text\/calendar/i);
      assert.ok(data.toString().startsWith('BEGIN:VCALENDAR'), 'Invalid feed');
    } else if (!['/robots.txt', '/sitemap.xml'].includes(target)) {
      assert.match(kind, /^text\/html/i);
      const html = data.toString();
      assert.ok(html.includes(hostMarker) && html.includes('Sparky’s Place'), 'Unexpected site');
      const hidden = /noindex/i.test(response.headers.get('x-robots-tag') || '');
      if (!branded) assert.ok(hidden, 'Provider alias indexed');
      if (pages.has(target)) {
        assert.ok(
          html.includes('rel="canonical" href="' + canonical + target + '"'),
          'Incorrect canonical URL',
        );
        if (branded)
          assert.ok(
            !hidden && !/<meta name="robots" content="[^"]*noindex/i.test(html),
            'Public page blocked from indexing',
          );
      }
      assert.ok(!publicationIssue(html), 'Editorial or build artifact');
      assert.ok(
        !/wp-(?:content|includes|json)\/|wpengine(?:powered)?\.com|elementor(?:-pro)?\//i.test(html),
        'Legacy dependency',
      );
      if (target === '/contact/' || target === '/resources/')
        assert.ok(
          html.includes('href="tel:988"') && html.includes('href="sms:988"') && html.includes('lang="es"'),
          'Missing bilingual support',
        );
    }
    return;
  }
  throw Error('Too many redirects');
}
const queue = [...paths].sort().values();
let failures = 0;
async function worker() {
  for (const path of queue) {
    try {
      await inspect(path);
      console.log('PASS', path);
    } catch (error) {
      failures++;
      console.error('FAIL', path, error.message.split('\n')[0].slice(0, 90));
    }
  }
}
console.log(new Date().toISOString(), origin, events.length, 'event paths in the original archive');
await Promise.all(Array.from({ length: 4 }, worker));
console.log(paths.size, 'distinct routes and assets,', failures, 'failures');
if (failures) process.exitCode = 1;
