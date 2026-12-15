import assert from 'node:assert/strict';
import { test } from 'node:test';
import { site } from '../src/data/site';
import { jsonLd, pageGraph } from '../src/lib/metadata';
import { GET as robots } from '../src/pages/robots.txt';
import { GET as sitemap } from '../src/pages/sitemap.xml';
import { publicList } from '../src/server/public-list';

test('Only the public calendar requests used by both hosts are crawlable under /api/', async () => {
  const response = robots();
  assert.match(response.headers.get('content-type') || '', /^text\/plain/);
  const text = await response.text();
  assert.match(text, /^User-agent: \*$/m);
  assert.match(text, /^Disallow: \/api\/$/m);
  const exceptions = [...text.matchAll(/^Allow: (\/api\/\S+)$/gm)].map((match) => match[1]);
  assert.deepEqual(exceptions.sort(), ['/api/site/?action=calendar$', '/api/site?action=calendar$']);

  // For this file's literal prefixes and $ anchors the longest matching rule wins.
  const rules = [...text.matchAll(/^(Allow|Disallow): (\S+)$/gm)]
    .map(([, directive, path]) => ({ directive, path: path! }))
    .sort((a, b) => b.path.length - a.path.length);
  const policy = (url: string) =>
    rules.find(({ path }) => (path.endsWith('$') ? url === path.slice(0, -1) : url.startsWith(path)))
      ?.directive;
  for (const path of ['/api/site', '/api/site/']) {
    assert.equal(policy(path + '?action=calendar'), 'Allow');
    for (const action of ['inbox', 'editor', 'session', 'calendar&extra=1', 'calendar-details']) {
      assert.equal(policy(path + '?action=' + action), 'Disallow', action);
    }
  }
  assert.equal(policy('/events/list/'), 'Allow');
});

test('The sitemap and linked page identities follow the configured public origin', async () => {
  const root = site.url + '/';
  assert.ok((await robots().text()).includes('Sitemap: ' + root + 'sitemap.xml\n'));
  const links = [...(await sitemap().text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!));
  const paths = new Set(links.map((url) => url.pathname));
  assert.equal(paths.size, links.length);
  assert.ok(paths.has('/events/list/') && paths.has('/events/month/'));
  for (const url of links) {
    assert.equal(url.href, site.url + url.pathname);
    assert.doesNotMatch(url.pathname, /^\/(?:admin|api|event|events\/day|contact\/sent)\//);
    const graph = JSON.parse(jsonLd(pageGraph(url.pathname, 'Test title', 'Test description')))['@graph'];
    const ids = new Set(graph.map((node: { '@id': string }) => node['@id']));
    assert.equal(ids.size, graph.length);
    assert.ok(ids.has(url.href + '#webpage'));
    for (const node of graph) {
      assert.ok(node['@id'].startsWith(root));
      for (const value of Object.values(node)) {
        if (value && typeof value === 'object' && '@id' in value) assert.ok(ids.has(value['@id']));
      }
    }
  }
});

test('The server-rendered meeting list keeps provider and preview addresses out of search', async () => {
  const calendar = async () => Response.json({ series: [] });
  const shell = '<main><template id="live-dates"></template></main>';
  for (const host of [
    'sparkys-place.com',
    'www.sparkys-place.com',
    'sparkys-place.vercel.app',
    'sparkys-place.netlify.app',
    'branch-preview.vercel.app',
  ]) {
    const response = await publicList(new Request('https://' + host + '/events/list/'), calendar, shell);
    assert.equal(response.status, 200);
    const branded = host === 'sparkys-place.com' || host === 'www.sparkys-place.com';
    assert.equal(response.headers.get('x-robots-tag'), branded ? null : 'noindex, nofollow', host);
  }
});
