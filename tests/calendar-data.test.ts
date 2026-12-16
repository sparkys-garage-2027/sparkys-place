import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendarFile, feed, googleEvent } from '../src/lib/calendar-file';
import { initialSchedule, monday, occurrence, tuesday, type Series } from '../src/lib/schedule';
import { saveSchema, seriesSchema } from '../src/lib/model';
import { scheduleMarkup } from '../src/server/public-list';

const now = new Date('2026-12-15T17:00:00Z');
const date = '2026-12-15';
const uploaded = '/api/site?action=flyer&file=' + 'a'.repeat(64) + '.pdf';
const unfolded = (text: string) => text.replaceAll('\r\n ', '');

test('A single rescheduled meeting cannot advertise a conflicting printed time or room', () => {
  const record = { ...tuesday, changes: { [date]: { startTime: '18:30', location: 'Community center' } } };
  const changed = occurrence(record, date);
  assert.equal(changed.flyer, undefined);
  assert.doesNotMatch(unfolded(calendarFile([changed], now)), /flyers\/tuesday.pdf/);
  const first = scheduleMarkup([record], now).split('</article>')[0]!;
  assert.match(first, /6:30\sPM/);
  assert.match(first, /Community center/);
  assert.doesNotMatch(first, /View flyer/);
  assert.equal(occurrence(record, '2026-12-22').flyer, tuesday.flyer);
  assert.equal(occurrence({ ...record, flyer: uploaded }, date).flyer, uploaded);
  const replacement = { ...record, changes: { [date]: { ...record.changes[date], flyer: uploaded } } };
  assert.equal(occurrence(replacement, date).flyer, uploaded);
  assert.ok(unfolded(calendarFile([occurrence(replacement, date)], now)).includes(uploaded));
});

test('Weekly handouts stay attached to their own dates while changes apply only when they conflict', () => {
  for (const s of initialSchedule) {
    assert.equal(occurrence(s, s.startDate).flyer, s.flyer);
    for (const change of [{ location: 'Other room' }, { endTime: '22:00' }, { title: 'Other group' }])
      assert.equal(occurrence({ ...s, ...change }, s.startDate).flyer, undefined);
  }
  assert.equal(occurrence({ ...tuesday, days: [5] }, '2026-12-18').flyer, undefined);
  const legacy = { ...tuesday, flyer: '/flyers/open-na.pdf' };
  assert.equal(occurrence(legacy, date).flyer, legacy.flyer);
  assert.equal(occurrence({ ...legacy, startTime: '20:00' }, date).flyer, undefined);
});

test('A Monday room change hides the printed flyer but keeps staff-written instructions', () => {
  const moved = { ...monday, changes: { [monday.startDate]: { location: 'Main hall, Suite 10-C' } } };
  const event = occurrence(moved, monday.startDate);
  assert.equal(event.flyer, undefined);
  assert.doesNotMatch(unfolded(calendarFile([event], now)), /Suite 10-E/);
  assert.equal(occurrence(moved, '2026-12-28').flyer, '/flyers/monday.pdf');
  assert.equal(occurrence(moved, '2026-12-28').description, monday.description);
  const custom = { ...moved, description: 'Use the side entrance.' };
  assert.equal(occurrence(custom, monday.startDate).description, custom.description);
});

test('A canceled calendar item keeps its subscription ID and event link without the invitation', () => {
  const record = { ...tuesday, changes: { [date]: { cancelled: true as const } } };
  const [canceled, next] = unfolded(feed([record], now))
    .split('BEGIN:VEVENT\r\n')
    .slice(1);
  assert.match(canceled!, /UID:open-na-2026-12-15@sparkys-place.com/);
  assert.match(canceled!, /STATUS:CANCELLED/);
  assert.match(canceled!, /URL:.*date=2026-12-15/);
  assert.match(canceled!, /DESCRIPTION:.*canceled/i);
  assert.doesNotMatch(canceled!, /flyers\/|welcome|Suite 10-E/);
  assert.match(next!, /STATUS:CONFIRMED/);
  assert.match(next!, /flyers\/tuesday.pdf/);
});

test('A no-script listing includes both ends of a multi-day archive entry', () => {
  const first = scheduleMarkup([], now, '2026-05-30').split('</article>')[0]!;
  assert.match(first, /Community Campout/);
  assert.match(first, /datetime="2026-05-29"/);
  assert.match(first, /datetime="2026-05-31"/);
  assert.match(first, /All day/);
});

test('Reject nonexistent Riverside times on save while keeping previously stored records readable', () => {
  const save = (record: Series) => saveSchema.safeParse({ record, revision: null });
  const once = { ...tuesday, days: [], startDate: '2027-03-14', startTime: '02:45', endTime: '03:15' };
  assert.equal(seriesSchema.safeParse(once).success, true);
  const invalid = save(once);
  assert.equal(invalid.success, false);
  assert.match(invalid.error!.issues[0]!.message, /2027-03-14/);
  assert.equal(save({ ...once, startTime: '01:45', endTime: '02:30' }).success, false);
  const weekly = { ...once, days: [0], startDate: '2027-03-07', until: '2027-03-21' };
  assert.equal(save(weekly).success, false);
  assert.equal(save({ ...weekly, changes: { '2027-03-14': { cancelled: true } } }).success, true);
  const regular = { ...weekly, startTime: '01:45' };
  assert.equal(save(regular).success, true);
  assert.equal(save({ ...regular, changes: { '2027-03-14': { startTime: '02:00' } } }).success, false);
  assert.equal(save({ ...once, startDate: '2027-03-13' }).success, true);
  assert.equal(save({ ...once, startDate: '2027-11-07', startTime: '01:30' }).success, true);
  const legacy = occurrence(once, once.startDate);
  assert.doesNotMatch(calendarFile([legacy], now), /DTEND:20270314T101500Z/);
  const [start, end] = new URL(googleEvent(legacy)).searchParams.get('dates')!.split('/');
  assert.ok(start! <= end!);
});

test('The selected Riverside directory supplies four one-hour meetings each week', () => {
  const file = unfolded(feed(initialSchedule, now));
  assert.doesNotMatch(file, /STATUS:TENTATIVE|8:30 PM|confirm the end time/);
  for (const record of initialSchedule) {
    const event = occurrence(record, record.startDate);
    const [start, end] = new URL(googleEvent(event)).searchParams.get('dates')!.split('/');
    const hours = record.days[0] === 6 ? ['20:00', '21:00'] : ['19:00', '20:00'];
    assert.deepEqual([record.startTime, record.endTime], hours);
    assert.ok(file.includes('DTSTART:' + start + '\r\nDTEND:' + end));
    assert.match(file, /STATUS:CONFIRMED/);
  }
});
test('A tentative staff listing can be confirmed without changing its subscription identity', () => {
  const original = unfolded(calendarFile([occurrence({ ...tuesday, tentative: true }, date)], now));
  assert.match(original, /STATUS:TENTATIVE/);
  assert.match(original, /DTEND:20261216T040000Z/);
  assert.match(original, /Tentative.*951-324-1032/);
  const current = seriesSchema.parse({ ...tuesday, tentative: false });
  const confirmed = unfolded(calendarFile([occurrence(current, date)], now));
  assert.match(confirmed, /STATUS:CONFIRMED/);
  assert.doesNotMatch(confirmed, /tentative/i);
  assert.equal(confirmed.match(/UID:.*/)?.[0], original.match(/UID:.*/)?.[0]);
  assert.equal(seriesSchema.safeParse({ ...tuesday, tentative: 'no' }).success, false);
});
