import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Public pages only. Never post a form, authenticate, or follow an external redirect.
const primary = 'https://sparkys-place.vercel.app';
const origin = (process.env.PUBLIC_SITE_URL || primary).replace(/\/$/, '');
assert.ok(
  [primary, 'https://sparkys-place.com', 'https://www.sparkys-place.com'].includes(origin),
  'Select the verified site',
);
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
  assert.ok(text.includes('rel="canonical" href="' + origin + path + '"'), 'Verify canonical on ' + path);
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
    origin === primary,
    'Unexpected indexing policy on ' + path,
  );
  assert.doesNotMatch(text, /wp-(?:content|includes|json)\/|wpengine(?:powered)?\.com|elementor(?:-pro)?\//i);
  return text;
}
const home = await page('/');
assert.ok(home.includes('id="next-date"') && home.includes('data-host="vercel"'));
const sitemap = await (await get('/sitemap.xml')).text();
const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => new URL(match[1]));
assert.ok(paths.every((url) => url.origin === origin));
assert.equal(paths.length, 10);
const pages = new Map();
for (const { pathname } of paths) if (pathname !== '/') pages.set(pathname, await page(pathname));
const html = pages.get('/events/list/') || '';
assert.ok(
  !html.includes('id="live-dates"') &&
    (html.includes('class="server-event"') || html.includes('No meetings are listed')),
  'Readable schedule is missing',
);
assert.ok(pages.get('/jobs/')?.includes('Arena Staffing'));
assert.ok(pages.get('/contact/')?.includes('/api/site/?action=contact'));
const feed = await (await get('/events/calendar.ics')).text();
assert.ok(feed.startsWith('BEGIN:VCALENDAR') && feed.includes('END:VCALENDAR'));
const rules = JSON.parse(readFileSync('vercel.json', 'utf8'));
for (const rule of rules.redirects.filter((rule) =>
  ['/events/', '/donate/', '/looking-for-a-job/', '/home-2/'].includes(rule.source),
)) {
  const result = await fetch(origin + rule.source, {
    redirect: 'manual',
    signal: AbortSignal.timeout(18000),
  });
  assert.ok([301, 302, 307, 308].includes(result.status));
  assert.equal(new URL(result.headers.get('location'), origin).href, origin + rule.destination);
}
console.log(
  'Verified ' +
    origin +
    ', ten canonical pages, visitor actions, the server schedule, calendar feed and redirects.',
);
