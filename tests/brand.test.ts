import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { globSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { legacy } from '../src/lib/history';
import { messageSchema, neutralEventText, seriesSchema } from '../src/lib/model';
import { saturday, initialSchedule } from '../src/lib/schedule';
import { handoutPaths, handout } from '../src/build/meeting-flyers';
import { retiredFlyer } from '../src/server/retired';

const digest = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
const retired =
  /\/(?:book-study|campout|casino|fireside|fundraiser|tuesday|community-(?:560|1160)|riverside-(?:800|1586))\.webp\b/i;

test('The original crest and website palette remain available', () => {
  assert.equal(
    digest('public/images/sparkys-place.png'),
    '7896aaeac68f8742e6e84c5f0e1c3f19a4a47c4bc34f56c6cd9acd2148673cce',
    'Restore the original full-size crest.',
  );
  assert.match(readFileSync('src/pages/index.astro', 'utf8'), /<Crest\b/);
  assert.match(readFileSync('src/components/Crest.astro', 'utf8'), /\/images\/sparkys-place\.png/);
  const css = readFileSync('src/styles/base.css', 'utf8').toLowerCase();
  const colors = new Set(
    Array.from(css.matchAll(/--[\w-]+:\s*#([\da-f]{3}|[\da-f]{6})\b/g), ([, hex]) =>
      hex!.length === 3 ? hex!.replace(/./g, '$&$&') : hex,
    ),
  );
  for (const color of ['e9612c', 'f7f5e9', '484544', '000000', 'ffffff', 'f8a000'])
    assert.ok(colors.has(color), `Missing brand color #${color}`);
});

test('Visitor pages use neutral names, imagery, icons and colors', () => {
  const files = globSync('src/**/*.{astro,ts,json,css}', {
    exclude: [
      'src/server/**',
      'src/pages/admin/**',
      'src/scripts/{editor,staff,staff-api}.ts',
      'src/styles/admin.css',
      'src/lib/model.ts',
    ],
  });
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    assert.ok(neutralEventText(source), `Review vehicle-themed wording in ${file}`);
    assert.doesNotMatch(source, retired, `Retired artwork in ${file}`);
    assert.doesNotMatch(
      source,
      /--green\b|#(?:1d3c34|1e352f|1e3933|11241e|243e36)\b/i,
      `Old theme in ${file}`,
    );
    for (const [icons] of source.matchAll(/import\s*\{[^}]+\}\s*from\s*['"]@lucide\/astro['"]/g))
      assert.doesNotMatch(
        icons,
        /\b(?:Bike|Car(?:Front|TaxiFront|avan)?|Bus(?:Front)?|Truck(?:Electric)?|Motorbike|Motorcycle|Tractor|Van)(?:Icon)?\b/,
        `Vehicle icon in ${file}`,
      );
  }
});

test('Public media excludes retired art and flyers without a reviewed calendar entry', async () => {
  const media = readdirSync('public', { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => (entry.parentPath + '/' + entry.name).replaceAll('\\', '/').slice('public'.length));
  for (const path of media) {
    assert.doesNotMatch(path, retired);
    assert.ok(neutralEventText(path), `Review media name ${path}`);
  }
  // Reviewed calendar data, not a fixed file count, determines which static flyers ship.
  const referenced = new Set(
    [...initialSchedule, ...legacy].flatMap(({ flyer }) => (flyer?.startsWith('/flyers/') ? [flyer] : [])),
  );
  // Keep the old download working for subscriptions issued before the two days were separated.
  referenced.add('/flyers/open-na.pdf');
  assert.deepEqual(
    new Set([...handoutPaths, ...media.filter((path) => path.startsWith('/flyers/'))]),
    referenced,
  );
  assert.ok(retiredFlyer('a5969f63be1c3b936d467730d21778a286ca76ec21904ac303d94d67aa7edc2c.pdf'));
  for (const file of referenced) {
    const bytes = handoutPaths.includes(file) ? await handout(file) : readFileSync('public' + file);
    if (handoutPaths.includes(file)) {
      assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
      assert.ok(bytes.length < 320_000, 'Oversized print file ' + file);
    }
    assert.ok(!retiredFlyer(createHash('sha256').update(bytes).digest('hex')), 'Retired media in ' + file);
  }
});

test('Public event wording is checked on series and individual dates', () => {
  for (const edit of [
    { title: 'Saturday Full Throttle Recovery' },
    { title: 'Community bike raffle' },
    { title: 'Full Throttle Recovery Group bike night' },
    { description: 'Join us for a MOTORCYCLE rally.' },
    { changes: { '2026-12-19': { title: 'Full–Throttle' } } },
    { changes: { '2026-12-19': { description: 'Biker night and poker run' } } },
  ]) {
    const result = seriesSchema.safeParse({ ...saturday, ...edit });
    assert.ok(!result.success, JSON.stringify(edit));
    assert.match(result.error.issues[0]!.message, /describe the meeting/i);
  }
  for (const entry of initialSchedule) assert.ok(seriesSchema.safeParse(entry).success, entry.id);
  const visit = {
    ...saturday,
    title: 'Food drive and community trip',
    description: 'Need a ride? Meet across the road and we’ll drive together.',
    location: '123 Motorcycle Drive',
  };
  assert.ok(seriesSchema.safeParse(visit).success);
  assert.ok(
    messageSchema.safeParse({
      name: 'Guest',
      email: 'guest@example.org',
      message: 'Can I park a motorcycle?',
    }).success,
  );
});

test('Both hosts preserve original event links and send retired media to reviewed destinations', () => {
  const redirects = JSON.parse(readFileSync('vercel.json', 'utf8')).redirects as {
    source: string;
    destination: string;
  }[];
  const mirror = new Map(
    Array.from(
      readFileSync('netlify.toml', 'utf8').matchAll(
        /from\s*=\s*"([^"]+)"\s+to\s*=\s*"([^"]+)"\s+status\s*=\s*301/g,
      ),
      ([, source, destination]) => [source!, destination!],
    ),
  );
  const paths = new Set(legacy.map(({ slug }) => '/event/' + slug + '/'));
  const before = new Map<string, string>();
  for (const { source, destination } of redirects) {
    if (!/^\/(event|wp-content|flyers)\//.test(source)) continue;
    assert.equal(mirror.get(source), destination, 'Check mirror redirect from ' + source);
    assert.ok(
      paths.has(destination) ||
        [
          '/flyers/saturday.pdf',
          '/flyers/bingo.webp',
          '/images/sparkys-place.png',
          '/images/crest.png',
        ].includes(destination),
      'Unexpected destination ' + destination,
    );
    if (source.startsWith('/event/')) {
      assert.ok(!before.has(destination), 'Merged distinct historical dates at ' + destination);
      before.set(destination, source);
    }
  }
  const original = [...paths].map((url) => before.get(url) || url).sort();
  // Fingerprint of the 62 unique public event paths before the rebrand.
  assert.equal(
    createHash('sha256').update(original.join('\n')).digest('hex'),
    '932d51dedff99ac3d65c56b698940834a0704007eba83e4f6d2cfa2a5370e8da',
  );
});
