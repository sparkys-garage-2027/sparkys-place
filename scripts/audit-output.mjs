import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import assert from 'node:assert/strict';
import { publicationIssue } from './publication.mjs';

const root = 'dist';
const site = new URL(process.env.PUBLIC_SITE_URL || 'https://sparkys-place.vercel.app');
const special = new Set(['/api/site', '/api/site/', '/events/calendar.ics']);
const original = /(?:https?|webcal):\/\/(?:www\.)?sparkys-place\.com\b|%2f%2f(?:www\.)?sparkys-place\.com/i;
const dependencies = /wp-(?:content|includes|json|admin)\/|wpengine(?:powered)?\.com|elementor(?:-pro)?\//i;
const branded = ['sparkys-place.com', 'www.sparkys-place.com'].includes(site.hostname);
assert.ok(
  site.protocol === 'https:' && site.href === site.origin + '/' && !site.username && !site.password,
  'Choose a public HTTPS origin with no path or credentials.',
);
for (const day of ['monday', 'tuesday', 'wednesday', 'saturday', 'open-na']) {
  const pdf = readFileSync(join(root, 'flyers', day + '.pdf'));
  const metadata = pdf.toString('utf8');
  assert.ok(
    metadata.includes('<xmp:CreatorTool>Sparky’s Place calendar</xmp:CreatorTool>') &&
      metadata.includes('<pdf:Producer>Sparky’s Place</pdf:Producer>'),
    day + ' publication credit',
  );
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-', day + ' flyer');
  assert.ok(pdf.length < 320_000 && pdf.length > 10_000, day + ' flyer size');
}
// Browsers can select a smaller crest while the original transparent PNG remains the fallback.
for (const size of [224, 400, 640]) {
  const image = readFileSync(join(root, 'images', 'crest-' + size + '.avif'));
  assert.equal(image.toString('ascii', 4, 12), 'ftypavif');
  assert.ok(image.length < 100_000, 'Check the responsive crest size');
}
const legacy = JSON.parse(readFileSync('src/data/history.json', 'utf8'));
const read = (file) => readFileSync(file, 'utf8');
const resolve = (path) => join(root, decodeURIComponent(path), path.endsWith('/') ? 'index.html' : '');
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name));
const html = files.filter((f) => f.endsWith('.html'));
const zeffy = 'https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-25212';
const problems = [];
// Inspect final HTML. Rendered metadata can differ from component source.
const pages = new Map();
const titles = new Set();
const descriptions = new Set();
function inspectPage(file, data, base) {
  if (!data.trimEnd().endsWith('</html>')) problems.push('Markup after </html> in ' + file);
  if (!data.includes('http-equiv="content-security-policy"'))
    problems.push('Missing security policy in ' + file);
  const privatePage = /^\/(?:admin\/|event\/|contact\/sent\/|404(?:\.html|\/))/.test(base.pathname);
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(data);
  if (noindex !== privatePage) problems.push('Unexpected indexing policy on ' + file);
  if (privatePage) return;
  const canonical = base.pathname === '/events/day/' ? site.origin + '/events/month/' : base.href;
  if (
    !data.includes('<link rel="canonical" href="' + canonical + '"') ||
    !data.includes('<meta property="og:url" content="' + canonical + '"')
  )
    problems.push('Canonical or share address in ' + file);
  const title = data.match(/<title>(.*?)<\/title>/)?.[1];
  const desc = data.match(/<meta name="description" content="([^"]+)"/)?.[1];
  if (
    !title ||
    !desc ||
    !data.includes('property="og:title" content="' + title + '"') ||
    !data.includes('property="og:description" content="' + desc + '"')
  )
    problems.push('Page title or description in ' + file);
  if (!data.includes('property="og:image" content="' + site.origin + '/images/sparkys-place.png"'))
    problems.push('Missing share image in ' + file);
  if ((data.match(/<h1\b/g) || []).length !== 1) problems.push('Missing or duplicate heading in ' + file);
  const graphText = data.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  const graph = JSON.parse(graphText || '{}')['@graph'] || [];
  const org = graph.find((n) => n['@type'] === 'NGO');
  const web = graph.find((n) => n['@type'] === 'WebSite');
  const place = graph.find((n) => n['@type'] === 'Place');
  const page = graph.find((n) => n['@id'] === canonical + '#webpage');
  if (
    !org ||
    !web ||
    !place ||
    !page ||
    org.url !== site.href ||
    page.url !== canonical ||
    web.url !== site.href ||
    page.isPartOf?.['@id'] !== web['@id'] ||
    web.publisher?.['@id'] !== org['@id'] ||
    org.location?.['@id'] !== place['@id'] ||
    !data.includes('href="tel:' + org.telephone + '"') ||
    !data.includes(org.address.streetAddress) ||
    !data.includes('href="mailto:' + org.email + '"') ||
    place.openingHoursSpecification?.dayOfWeek?.length !== 7 ||
    !org.sameAs.every((url) => data.includes(url)) ||
    graph.some((n) => n['@type'] === 'JobPosting')
  )
    problems.push('Missing or inconsistent organization metadata in ' + file);
  if (canonical !== base.href) return;
  if (titles.has(title) || descriptions.has(desc)) problems.push('Duplicate page metadata in ' + file);
  pages.set(canonical, file);
  titles.add(title);
  descriptions.add(desc);
}
let checked = 0;
function check(link, file, base) {
  if (/^(?:tel|sms|mailto|webcal|data):/.test(link)) return;
  const target = new URL(link.replaceAll('&amp;', '&'), base);
  if (target.origin !== site.origin || special.has(target.pathname)) return;
  const filePath = resolve(target.pathname);
  if (!existsSync(filePath)) problems.push(file + ' → ' + link);
  else if (
    target.hash &&
    filePath.endsWith('.html') &&
    !read(filePath).includes('id="' + decodeURIComponent(target.hash.slice(1)) + '"')
  )
    problems.push('Missing target ' + link + ' in ' + file);
  checked++;
}
for (const file of files) {
  if (!/\.(?:html|svg|js|css|ics|xml|txt|json|map)$/.test(file)) continue;
  const data = read(file);
  const issue = publicationIssue(data, file);
  if (issue) problems.push(issue + ' in ' + file);
  const base = new URL(relative(root, file).replace(/index\.html$/, ''), site);
  if (dependencies.test(data) || (!branded && original.test(data))) problems.push('Legacy host in ' + file);
  if (/SPARKYS_(?:SECRET|SETUP_HASH)|BLOB_READ_WRITE_TOKEN|RESEND_API_KEY|424[-.]207[-.]7478/.test(data))
    problems.push('Server-only data in ' + file);
  if (file.endsWith('.html')) {
    if (/<\/a>[\p{L}\p{N}]/iu.test(data)) problems.push('Missing space after link in ' + file);
    if (!data.includes('http-equiv="refresh"')) {
      inspectPage(file, data, base);
      if (!data.includes(zeffy)) problems.push('Missing donation link on ' + file);
      if (!data.includes('href="/jobs/"')) problems.push('Missing jobs page on ' + file);
      if (!data.includes('lang="en"')) problems.push('Missing language on ' + file);
    }
    for (const [, link] of data.matchAll(/(?:\s)(?:src|href|action)="([^"]+)"/gi)) check(link, file, base);
    for (const [, collection] of data.matchAll(/srcset="([^"]+)"/gi))
      for (const image of collection.split(',')) check(image.trim().split(' ')[0], file, base);
  }
  if (file.endsWith('.css'))
    for (const [, url] of data.matchAll(/url\(["']?([^)'"]+)["']?\)/g)) check(url, file, base);
}
for (const { slug, flyer } of legacy) {
  const page = '/event/' + slug + '/';
  check(page, 'event archive', site);
  if (flyer) check(flyer, page, site);
}
const listed = [...read('dist/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
for (const url of listed) check(url, 'sitemap', site);
assert.deepEqual(listed.sort(), [...pages.keys()].sort(), 'Include each canonical page once in the sitemap');
assert.ok(listed.includes(site.origin + '/events/list/'));
assert.ok(read('dist/robots.txt').includes('Sitemap: ' + site.origin + '/sitemap.xml'));
console.log('Checked ' + listed.length + ' canonical pages, sitemap entries and linked structured data.');
assert.equal(legacy.length, 62);
assert.equal(problems.length, 0, problems.slice(0, 20).join('\n'));
console.log(
  'Verified ' +
    html.length +
    ' HTML files, ' +
    checked +
    ' local links and assets, and ' +
    legacy.length +
    ' original event URLs.',
);
