import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateLabel, today, wallTime, validDate, shiftMonth, lastOfMonth, addDays } from '../src/lib/dates';
import { expand, saturday, hasEnded, eventPath, occurrence, type Series } from '../src/lib/schedule';
import { seriesSchema } from '../src/lib/model';
import { calendarFile, feed, googleEvent } from '../src/lib/calendar-file';
import { legacy, allEvents } from '../src/lib/history';
import { buildMode, primaryProject } from '../src/lib/hosting';

test('Dates use the Riverside calendar and Pacific daylight saving rules', () => {
  assert.equal(today(new Date('2027-01-01T07:59Z')), '2026-12-31');
  assert.equal(today(new Date('2027-07-01T07:00Z')), '2027-07-01');
  assert.equal(shiftMonth('2026-12-31', 1), '2027-01-01');
  assert.equal(lastOfMonth('2028-02-12'), '2028-02-29');
  assert.equal(addDays('2028-02-29', 1), '2028-03-01');
  assert.equal(validDate('2026-02-29'), false);
  assert.equal(validDate('bad'), false);
  assert.equal(dateLabel('2026-12-19'), 'Saturday, December 19, 2026');
  assert.equal(wallTime('2027-03-13', '20:00').toISOString(), '2027-03-14T04:00:00.000Z');
  assert.equal(wallTime('2027-03-20', '20:00').toISOString(), '2027-03-21T03:00:00.000Z');
  assert.equal(wallTime('2027-11-13', '20:00').toISOString(), '2027-11-14T04:00:00.000Z');
  assert.equal(hasEnded(occurrence(saturday, '2026-12-19'), new Date('2026-12-20T05:29Z')), false);
  assert.equal(hasEnded(occurrence(saturday, '2026-12-19'), new Date('2026-12-20T05:30Z')), true);
});
test('Multi-day weekly series uses one shared flyer, honors inclusive limits and one-date changes', () => {
  const record: Series = {
    ...saturday,
    days: [1, 2],
    startDate: '2026-12-19',
    until: '2027-01-05',
    changes: { '2026-12-22': { cancelled: true }, '2026-12-28': { startTime: '19:00' } },
  };
  assert.equal(seriesSchema.safeParse(record).success, true);
  const events = expand([record], '2026-12-01', '2027-01-31');
  assert.deepEqual(
    events.map((e) => e.date),
    ['2026-12-21', '2026-12-28', '2026-12-29', '2027-01-04', '2027-01-05'],
  );
  assert.ok(events.every((e) => e.flyer === record.flyer));
  assert.equal(events[1]?.startTime, '19:00');
  assert.equal(events[2]?.startTime, '20:00');
  assert.equal(expand([{ ...record, published: false }], '2026-12-01', '2027-01-31').length, 0);
  assert.equal(expand([{ ...saturday, days: [] }], '2026-12-01', '2027-12-31').length, 1);
  assert.equal(expand([saturday], '2027-01-01', '2027-12-31').length, 52);
  assert.equal(expand([saturday], '2028-01-01', '2028-12-31').length, 53);
});
test('The editor rejects impossible dates, invalid times, file URLs and out-of-series overrides', () => {
  for (const values of [
    { days: [1, 1] },
    { startTime: '25:00' },
    { endTime: '18:00' },
    { days: [], until: '2027-01-01' },
    { until: '2026-12-04' },
    { days: [2], until: '2026-12-06' },
    { startDate: '2026-13-01' },
    { changes: { '2026-12-14': { cancelled: true } } },
    { flyer: 'https://example.org/doc.pdf' },
    { flyer: 'javascript:alert()' },
    { changes: { '2026-12-19': { startTime: '23:00' } } },
  ]) {
    assert.equal(seriesSchema.safeParse({ ...saturday, ...values }).success, false, JSON.stringify(values));
  }
});
test('Calendar exports use stable IDs, UTC, escaped fields and valid UTF-8 folds', () => {
  const change = { ...saturday, changes: { '2026-12-19': { cancelled: true as const } } };
  const output = feed([change], new Date('2026-12-15T17:00Z'));
  assert.ok(output.includes('UID:saturday-open-recovery-2026-12-19@sparkys-place.com'));
  assert.match(output, /STATUS:CANCELLED/);
  assert.match(output, /DTSTART:20261220T040000Z/);
  assert.match(output, /DTSTART:20270321T030000Z/);
  assert.ok(!output.includes('https://sparkys-place.com'));
  const event = { ...occurrence(saturday, '2026-12-19'), description: 'Éè🙂'.repeat(100) + '\nTEST,ONE;TWO' };
  const single = calendarFile([event]);
  assert.ok(single.split('\r\n').every((line) => Buffer.byteLength(line) <= 75));
  assert.ok(single.replaceAll('\r\n ', '').includes('Éè🙂'.repeat(100) + '\\nTEST\\,ONE\\;TWO'));
  assert.equal(new URL(googleEvent(event)).searchParams.get('dates'), '20261220T040000Z/20261220T053000Z');
  const other = calendarFile([{ ...event, allDay: true, endDate: '2026-12-20' }]);
  assert.ok(other.includes('DTEND;VALUE=DATE:20261221'));
});
test('All legacy detail links survive without duplicates on the new calendar', () => {
  assert.equal(legacy.length, 62);
  assert.equal(new Set(legacy.map(eventPath)).size, 62);
  assert.equal(allEvents([saturday], '2026-12-19', '2026-12-19').length, 1);
  assert.equal(allEvents([], '2026-12-19', '2026-12-19').length, 0);
  assert.ok(legacy.every((e) => validDate(e.date) && e.slug && (!e.flyer || e.flyer.startsWith('/flyers/'))));
});
test('Build isolation distinguishes staff, mirrors and branch previews', () => {
  assert.equal(buildMode({ VERCEL_ENV: 'production', VERCEL_PROJECT_ID: primaryProject }), 'vercel');
  assert.equal(buildMode({ VERCEL_ENV: 'preview' }), 'static');
  assert.equal(buildMode({ NETLIFY: 'true', CONTEXT: 'deploy-preview' }), 'static');
  assert.equal(buildMode({ NETLIFY: 'true', CONTEXT: 'production' }), 'mirror');
  assert.equal(
    buildMode({ NETLIFY: 'true', CONTEXT: 'production', SPARKYS_NETLIFY_STANDALONE: '1' }),
    'netlify',
  );
});
