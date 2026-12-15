import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dateLabel,
  today,
  weekDay,
  wallTime,
  validDate,
  shiftMonth,
  lastOfMonth,
  addDays,
} from '../src/lib/dates';
import {
  expand,
  changedDetails,
  saturday,
  monday,
  tuesday,
  wednesday,
  initialSchedule,
  hasEnded,
  eventPath,
  occurrence,
  type Series,
} from '../src/lib/schedule';
import { seriesSchema } from '../src/lib/model';
import { calendarFile, feed, googleEvent } from '../src/lib/calendar-file';
import { site } from '../src/data/site';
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
  assert.equal(hasEnded(occurrence(saturday, '2026-12-19'), new Date('2026-12-20T04:59Z')), false);
  assert.equal(hasEnded(occurrence(saturday, '2026-12-19'), new Date('2026-12-20T05:00Z')), true);
});
test('Multi-day weekly series uses one shared flyer, honors inclusive limits and one-date changes', () => {
  const record: Series = {
    ...saturday,
    days: [1, 2],
    // A staff-uploaded handout can cover multiple weekdays. The default prints Saturday only.
    flyer: '/api/site?action=flyer&file=' + 'a'.repeat(64) + '.pdf',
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
  const links = output
    .replaceAll('\r\n ', '')
    .split('\r\n')
    .filter((line) => line.startsWith('URL:'));
  assert.ok(links.length > 0);
  for (const row of links) {
    assert.equal(new URL(row.slice(4)).origin, site.url);
    assert.doesNotMatch(row, /wp-content|wp-includes|elementor|wpengine/i);
  }
  const event = { ...occurrence(saturday, '2026-12-19'), description: 'Éè🙂'.repeat(100) + '\nTEST,ONE;TWO' };
  const single = calendarFile([event]);
  assert.ok(single.split('\r\n').every((line) => Buffer.byteLength(line) <= 75));
  assert.ok(single.replaceAll('\r\n ', '').includes('Éè🙂'.repeat(100) + '\\nTEST\\,ONE\\;TWO'));
  assert.equal(new URL(googleEvent(event)).searchParams.get('dates'), '20261220T040000Z/20261220T050000Z');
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

test('The November archive and six later calendar links stay distinct from active series', () => {
  const archive = legacy.filter((row) => row.date <= '2026-09-30');
  assert.equal(archive.length, 56);
  const count = (day: number) =>
    archive.filter((row) => weekDay(row.date) === day && row.startTime === '19:00');
  assert.equal(count(1).length, 14);
  assert.equal(count(2).length, 21);
  assert.equal(count(3).length, 16);
  assert.ok(
    count(1).every((row) => !row.location.includes('Suite') && row.description.includes('different suites')),
  );
  assert.ok([...count(2), ...count(3)].every((row) => row.location.includes('Suite 10-E')));
  assert.equal(archive.find((e) => e.id === 'wp-123')?.endTime, '19:30');
  assert.equal(legacy.filter((e) => e.id === saturday.id).length, 3);
  assert.equal(legacy.find((e) => e.id === 'wp-215')?.date, '2026-11-30');
  assert.equal(expand([saturday], '2026-11-30', '2026-11-30').length, 0);
});

test('Four independent Riverside schedules have their own weekly recurrence, room and flyer', () => {
  const next = allEvents(initialSchedule, '2026-12-15', '2026-12-21');
  assert.deepEqual(
    next.map((e) => [e.date, e.title, e.startTime, e.endTime, e.flyer]),
    [
      ['2026-12-15', 'Full Throttle Recovery Group', '19:00', '20:00', '/flyers/tuesday.pdf'],
      ['2026-12-16', 'NA Book Study', '19:00', '20:00', '/flyers/wednesday.pdf'],
      ['2026-12-19', 'Share Your Disease', '20:00', '21:00', '/flyers/saturday.pdf'],
      ['2026-12-21', 'Riverside Fireside Chat', '19:00', '20:00', '/flyers/monday.pdf'],
    ],
  );
  assert.match(wednesday.description, /It Works: How and Why/);
  assert.match(monday.description, /AA/);
  assert.match(tuesday.description, /NA/);
  const year = expand(initialSchedule, '2027-01-01', '2027-12-31');
  assert.equal(year.length, 208);
  assert.equal(new Set(initialSchedule.map((s) => s.flyer)).size, 4);
  for (const series of initialSchedule) {
    const dates = year.filter((e) => e.id === series.id);
    assert.equal(dates.length, 52);
    assert.ok(
      dates.every(
        (e) =>
          e.location.includes(series === monday ? 'Suite 10-C' : 'Suite 10-E') &&
          e.flyer === series.flyer &&
          weekDay(e.date) === series.days[0],
      ),
    );
  }
  const subscription = calendarFile(next);
  for (const date of ['2026-12-15', '2026-12-16'])
    assert.ok(subscription.includes('UID:open-na-' + date + '@sparkys-place.com'));
  assert.match(subscription, /Suite 10-C/);
  assert.match(subscription, /Suite 10-E/);
  for (const date of ['2026-12-05', '2026-12-12']) {
    const old = allEvents(initialSchedule, date, date);
    assert.equal(old.length, 1);
    assert.equal(old[0]?.endTime, '21:30');
    assert.equal(old[0]?.flyer, undefined);
  }
});

test('One-date time changes preserve later corrections to the regular room and title', () => {
  const date = '2026-12-16';
  const changes = { [date]: changedDetails(wednesday, { ...wednesday, startTime: '19:15' }) };
  assert.deepEqual(changes[date], { startTime: '19:15' });
  const result = occurrence(
    { ...wednesday, title: 'Updated book study', location: 'New room', changes },
    date,
  );
  assert.equal(result.startTime, '19:15');
  assert.equal(result.location, 'New room');
  assert.equal(result.title, 'Updated book study');
});
