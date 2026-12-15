import test from 'node:test';
import assert from 'node:assert/strict';
import { publicList, scheduleMarkup } from '../src/server/public-list';
import { saturday } from '../src/lib/schedule';
import { arena, partnerReferral } from '../src/lib/arena';
import { pageGraph, jsonLd } from '../src/lib/metadata';
import { site } from '../src/data/site';

const now = new Date('2026-12-20T06:01:00Z');
const shell = '<main><template id="live-dates"></template></main>';
test('The meeting list uses Pacific time, honors changes and never exposes drafts', () => {
  const upcoming = {
    ...saturday,
    changes: {
      '2026-12-26': { cancelled: true as const },
      '2027-01-02': { title: 'Open house', startTime: '18:00' },
    },
  };
  const html = scheduleMarkup([upcoming, { ...saturday, published: false, title: 'Private draft' }], now);
  assert.doesNotMatch(html, /2026-12-19|Private draft/);
  const canceled = html.split('</article>')[0]!;
  assert.match(canceled, /Canceled.*Share Your Disease.*2026-12-26/);
  assert.doesNotMatch(canceled, /flyer|directions|Suite|welcome/i);
  assert.match(html, /Open house.*2027-01-02.*6:00\sPM/);
  assert.match(html, /href="\/flyers\/saturday.pdf"/);
  assert.match(scheduleMarkup([upcoming], now, '2026-12-19'), /2026-12-19/);
  assert.match(scheduleMarkup([], now), /No meetings are listed/);
});

test('User content stays text and only approved local flyer routes can be rendered', () => {
  const html = scheduleMarkup(
    [
      {
        ...saturday,
        title: 'Coffee & friends <i>',
        description: '$& </article> "hey"',
        location: 'Community center #2',
        flyer: 'https://example.org/test.pdf',
      },
    ],
    now,
  );
  assert.match(html, /Coffee &amp; friends &lt;i&gt;/);
  assert.match(html, /&lt;\/article&gt;/);
  assert.doesNotMatch(html, /example.org|<i>/);
  assert.match(html, /destination=Community%20center%20%232/);
  const file = '/api/site?action=flyer&file=' + '1'.repeat(64) + '.jpg';
  assert.match(scheduleMarkup([{ ...saturday, flyer: file }], now), /flyer&amp;file=1{64}\.jpg/);
});

test('The server returns public HTML or a helpful error, never the provider response or a stale calendar', async () => {
  const url = 'https://sparkys-place.vercel.app/events/list/?date=2026-12-19';
  const req = new Request(url);
  const fetchCalendar = async () =>
    Response.json({ series: [{ ...saturday, title: '$& public' }], other: 'never output' });
  const response = await publicList(req, fetchCalendar, shell);
  assert.equal(response.status, 200);
  // Rewrites sometimes expose an internal function path to the handler.
  const canonical = await publicList(
    new Request('https://sparkys-place.com/api/schedule'),
    fetchCalendar,
    shell,
  );
  assert.equal(canonical.headers.get('x-robots-tag'), null);
  assert.match(response.headers.get('x-robots-tag') || '', /noindex/);
  assert.match(response.headers.get('content-type') || '', /text\/html/);
  const text = await response.text();
  assert.match(text, /\$&amp; public/);
  assert.doesNotMatch(text, /live-dates|never output/);
  const head = await publicList(new Request(url, { method: 'HEAD' }), fetchCalendar, shell);
  assert.equal(await head.text(), '');
  assert.equal((await publicList(new Request(url, { method: 'POST' }), fetchCalendar, shell)).status, 405);
  for (const resolver of [
    async () => new Response('sensitive', { status: 503 }),
    async () => {
      throw new Error('sensitive');
    },
  ]) {
    const err = await publicList(req, resolver, shell);
    assert.equal(err.status, 503);
    assert.equal(err.headers.get('cache-control'), 'no-store');
    const body = await err.text();
    assert.match(body, /tel:\+19513241032/);
    assert.doesNotMatch(body, /sensitive|2026-12-19/);
  }
});
test('Search metadata connects the visible venue, public number, verified social profiles and canonical address', () => {
  const data = pageGraph('/contact/', 'Contact', 'Public information');
  const [org, image, place, web, page] = JSON.parse(jsonLd(data))['@graph'];
  assert.equal(page['@type'], 'ContactPage');
  assert.equal(page.url, site.url + '/contact/');
  assert.equal(page.isPartOf['@id'], web['@id']);
  assert.equal(page.mainEntity['@id'], org['@id']);
  assert.equal(org.telephone, site.phoneLink.slice(4));
  assert.equal(org.logo['@id'], image['@id']);
  assert.equal(org.location['@id'], place['@id']);
  assert.deepEqual(org.sameAs, [site.facebook, site.instagram]);
  assert.equal(place.address.streetAddress, site.street);
  assert.equal(place.openingHoursSpecification.dayOfWeek.length, 7);
  assert.doesNotMatch(jsonLd(pageGraph('/jobs/', '</script>', 'x')), /<\/script>|JobPosting/);
});
test('Arena referral activation requires both a configured URL and an exact approval', () => {
  assert.equal(partnerReferral(''), null);
  const testURL = arena.registration + '?source=local-test-only';
  assert.equal(partnerReferral(undefined, testURL), null);
  assert.equal(partnerReferral(testURL, testURL), testURL);
  assert.throws(() => partnerReferral(testURL), /must match/);
  assert.throws(() => partnerReferral(testURL + '&extra=1', testURL), /must match/);
  assert.throws(() => partnerReferral(testURL.replace('local', 'other'), testURL), /must match/);
  assert.throws(() => partnerReferral(arena.registration + '?source='), /must match/);
  assert.throws(() => partnerReferral(arena.locations + '?other=1'), /must match/);
});

test('Even a matching Arena configuration must use a safe, specific campaign destination', () => {
  for (const invalid of [
    arena.registration,
    arena.registration + '?source=',
    arena.registration + '?source=%20',
    arena.registration + '/#apply',
    arena.locations,
    arena.locations + '?other=1',
    'https://www.arenastaffing.net/jobseekers',
    'https://arena.talent-trekker.com/',
    'https://arena.talent-trekker.com.example.org/',
    'http://arenastaffing.net/apply',
    'https://x@arenastaffing.net/apply',
    'https://arenastaffing.net:8443/apply',
    'https://arenastaffing.net/apply#fragment',
    'javascript:alert(1)',
    'invalid',
  ])
    assert.throws(() => partnerReferral(invalid, invalid));
});
