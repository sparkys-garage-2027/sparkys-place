import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import assert from 'node:assert/strict';

const root = 'dist';
const site = new URL(process.env.PUBLIC_SITE_URL || 'https://sparkys-place.vercel.app');
const special = new Set(['/api/site', '/api/site/', '/events/calendar.ics']);
const original =
  /https?:\/\/(?:www\.)?sparkys-place\.com\b|webcal:\/\/(?:www\.)?sparkys-place\.com\b|%2f%2fsparkys-place\.com|wp-(?:content|includes|json)\/|wpengine(?:powered)?\.com|elementor(?:-pro)?\//i;
const legacy = JSON.parse(readFileSync('src/data/history.json', 'utf8'));
const read = (file) => readFileSync(file, 'utf8');
const resolve = (path) => join(root, decodeURIComponent(path), path.endsWith('/') ? 'index.html' : '');
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name));
const html = files.filter((f) => f.endsWith('.html'));
const zeffy = 'https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-25212';
const problems = [];
let checked = 0;
function check(link, file, base) {
  if (/^(?:tel|mailto|webcal|data):/.test(link)) return;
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
  if (!/\.(?:html|svg|js|css|ics|xml|txt|json)$/.test(file)) continue;
  const data = read(file);
  const base = new URL(relative(root, file).replace(/index\.html$/, ''), site);
  if (site.hostname !== 'sparkys-place.com' && original.test(data)) problems.push('Legacy host in ' + file);
  if (/SPARKYS_(?:SECRET|SETUP_HASH)|BLOB_READ_WRITE_TOKEN|RESEND_API_KEY|424[-.]207[-.]7478/.test(data))
    problems.push('Server-only data in ' + file);
  if (file.endsWith('.html')) {
    if (!data.includes('http-equiv="refresh"')) {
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
for (const [, url] of read('dist/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)) check(url, 'sitemap', site);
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
