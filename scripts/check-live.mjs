import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { isMirror } from './check-origin.mjs';

// Public pages only. Never post a form, authenticate, or follow an external redirect.
const primary = 'https://sparkys-place.vercel.app';
const canonical = (process.env.PUBLIC_SITE_URL || primary).replace(/\/$/, '');
assert.ok(
  [primary, 'https://sparkys-place.com', 'https://www.sparkys-place.com'].includes(canonical),
  'Select the verified site',
);
const origin = (process.env.CHECK_ORIGIN || canonical).replace(/\/$/, '');
const mirror = isMirror(origin);
assert.ok(mirror || [primary, canonical].includes(origin), 'Select the production origin to check');
const title = 'Sparky’s Place';
const donate = 'https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-25212';

async function get(path) {
  const response = await fetch(new URL(path, origin), {
    redirect: 'manual',
    signal: AbortSignal.timeout(18000),
  });
  assert.equal(response.status, 200, 'Unexpected response on ' + path + ' (' + response.status + ')');
  return response;
}
async function page(path) {
  const response = await get(path);
  const text = await response.text();
  assert.ok(text.includes('rel="canonical" href="' + canonical + path + '"'), 'Verify canonical on ' + path);
  assert.ok(
    text.includes('href="' + donate + '"') &&
      text.includes('href="/jobs/"') &&
      text.includes('href="tel:+19513241032"'),
    'Missing visitor action on ' + path,
  );
  assert.ok(
    text.includes(title) &&
      text.includes('application/ld+json') &&
      text.includes('http-equiv="content-security-policy"'),
    'Missing metadata or security policy on ' + path,
  );
  assert.equal(
    /noindex/i.test(response.headers.get('x-robots-tag') || ''),
    origin === primary || mirror,
    'Unexpected indexing policy on ' + path,
  );
  assert.doesNotMatch(text, /wp-(?:content|includes|json)\/|wpengine(?:powered)?\.com|elementor(?:-pro)?\//i);
  return text;
}
const home = await page('/');
assert.ok(
  home.includes('id="next-date"') && home.includes(mirror ? 'data-host="mirror"' : 'data-host="vercel"'),
);
const sitemap = await (await get('/sitemap.xml')).text();
const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => new URL(match[1]));
assert.ok(paths.every((url) => url.origin === canonical));
assert.equal(paths.length, 10);
assert.equal(new Set(paths.map((url) => url.pathname)).size, 10);
const robots = await (await get('/robots.txt')).text();
assert.ok(robots.includes('Sitemap: ' + canonical + '/sitemap.xml'));
const pages = new Map();
for (const { pathname } of paths) if (pathname !== '/') pages.set(pathname, await page(pathname));
const html = pages.get('/events/list/') || '';
assert.ok(
  !html.includes('id="live-dates"') &&
    (html.includes('class="server-event"') || html.includes('No meetings are listed')),
  'Readable schedule is missing',
);
const subscription = 'webcal://' + new URL(primary).host + '/events/calendar.ics';
assert.ok(
  html.includes('href="' + subscription + '"') && html.split(encodeURIComponent(subscription)).length === 3,
  'Check the Apple, Google and Outlook hosts',
);
assert.ok(pages.get('/jobs/')?.includes('Arena Staffing'));
assert.ok(
  pages.get('/contact/')?.includes(mirror ? '/api/site?action=contact' : '/api/site/?action=contact'),
);
async function checkFeed(path) {
  const response = await get(path);
  assert.match(response.headers.get('content-type') || '', /^text\/calendar\b/i);
  const data = await response.text();
  assert.ok(data.startsWith('BEGIN:VCALENDAR') && data.includes('END:VCALENDAR'));
  const unfolded = data.replaceAll('\r\n ', '');
  for (const link of unfolded.matchAll(/^(?:URL:|(?!URL:)DESCRIPTION:.*\\n)(https:\/\/[^\s]+)$/gm)) {
    assert.equal(new URL(link[1]).origin, primary, 'Calendar link points to an unverified host');
  }
}
const feed = '/events/calendar.ics';
await checkFeed(feed);
async function redirect(path, destination) {
  const result = await fetch(origin + path, {
    redirect: 'manual',
    signal: AbortSignal.timeout(18000),
  });
  assert.ok([301, 302, 307, 308].includes(result.status), 'Missing redirect for ' + path);
  const next = new URL(result.headers.get('location'), origin);
  assert.equal(next.origin, origin);
  if (mirror && destination === '/events/calendar.ics' && path.includes('ical=1')) {
    assert.equal(
      next.pathname + next.search,
      '/api/site?action=feed',
      'Expected a single redirect for ' + path,
    );
    return next.pathname + next.search;
  }
  assert.equal(next.pathname, destination, 'Unexpected destination for ' + path);
  return next.pathname + next.search;
}
await checkFeed(await redirect('/calendar-preview.ics', feed));
for (const path of [
  '/',
  '/events/',
  '/events/list/',
  '/events/month/',
  '/events/day/',
  '/events/today/',
  '/events/2026-12-19/',
  '/events/month/2027-01/',
  '/events/list/page/2/',
]) {
  for (const query of ['ical', 'outlook-ical'])
    await checkFeed(await redirect(path + '?' + query + '=1', feed));
}
for (const path of [
  '/events/list/?eventDisplay=past',
  '/events/list/page/2/?eventDisplay=past',
  '/events/list/page/5/',
]) {
  await get(await redirect(path, '/past-events/'));
}
const datedMonth = await redirect('/events/month/2027-01/', '/events/month/');
const target = new URL(datedMonth, origin);
assert.ok(
  target.searchParams.get('date') === '2027-01-01' || target.searchParams.get('period') === '2027-01',
  'Month lost its requested period',
);
await get(datedMonth);
const rules = JSON.parse(readFileSync('vercel.json', 'utf8'));
for (const rule of rules.redirects.filter(
  (rule) =>
    !rule.has &&
    [
      '/events/',
      '/donate/',
      '/looking-for-a-job/',
      '/home-2/',
      '/feed/',
      '/events/feed/',
      '/comments/feed/',
    ].includes(rule.source),
)) {
  assert.equal(await redirect(rule.source, rule.destination), rule.destination);
}
console.log(
  'Verified ' +
    origin +
    ', ten canonical pages at ' +
    canonical +
    ', visitor actions, the live list, calendar feed, subscription links, dated months and archive redirects.',
);
