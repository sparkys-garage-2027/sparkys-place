import { site, venue } from '../data/site.js';
import { addDays, wallTime, weekDay, today } from './dates.js';

export type Details = {
  title: string;
  startTime: string;
  endTime?: string;
  description: string;
  location: string;
  flyer?: string;
};
// A one-date change must keep inheriting the other details from the series.
export function changedDetails(series: Details, values: Details): Partial<Details> {
  const changed: Partial<Details> = {};
  for (const key of ['title', 'description', 'location', 'startTime', 'endTime', 'flyer'] as const) {
    const value = values[key];
    if (value !== undefined && value !== series[key]) changed[key] = value;
  }
  return changed;
}
export type Change = { cancelled: true } | Partial<Details>;
export type Series = Details & {
  id: string;
  startDate: string;
  days: number[];
  until?: string;
  changes: Record<string, Change>;
  published: boolean;
  tentative?: boolean;
};
export type Occurrence = Details & {
  id: string;
  date: string;
  endDate?: string;
  slug?: string;
  allDay?: boolean;
  cancelled?: boolean;
  tentative?: boolean;
};
export const saturday: Series = {
  id: 'saturday-open-recovery',
  title: 'Share Your Disease',
  description: 'An open meeting for people in all forms of recovery. Newcomers are welcome.',
  location: venue,
  startDate: '2026-12-19',
  days: [6],
  startTime: '20:00',
  endTime: '21:00',
  flyer: '/flyers/saturday.pdf',
  changes: {},
  published: true,
};
export const monday: Series = {
  id: 'riverside-fireside-chat',
  title: 'Riverside Fireside Chat',
  description: 'Open AA discussion. Meet next door to Sparky’s Place in Suite 10-C.',
  location: 'Sparky’s Garage, 12155 Magnolia Ave, Suite 10-C, Riverside, CA 92503',
  startDate: '2026-12-21',
  days: [1],
  startTime: '19:00',
  endTime: '20:00',
  flyer: '/flyers/monday.pdf',
  changes: {},
  published: true,
};
export const tuesday: Series = {
  id: 'open-na-tuesday',
  title: 'Full Throttle Recovery Group',
  description:
    'Open Narcotics Anonymous (NA) meeting. Children are welcome. Wheelchair accessible. Questions? Call 951-324-1032.',
  location: venue,
  startDate: '2026-12-15',
  days: [2],
  startTime: '19:00',
  endTime: '20:00',
  flyer: '/flyers/tuesday.pdf',
  changes: {},
  published: true,
};
export const wednesday: Series = {
  id: 'open-na-wednesday',
  title: 'NA Book Study',
  description:
    'Open NA meeting with Full Throttle Recovery Group. Topics rotate and may include “It Works: How and Why” and the Twelve Steps. Children are welcome. Wheelchair accessible.',
  location: venue,
  startDate: '2026-12-16',
  days: [3],
  startTime: '19:00',
  endTime: '20:00',
  flyer: '/flyers/wednesday.pdf',
  changes: {},
  published: true,
};
export const initialSchedule: Series[] = [monday, tuesday, wednesday, saturday];

export function publicDescription(event: Occurrence) {
  if (!event.tentative || event.cancelled) return event.description;
  return ['Tentative. Call ' + site.phone + ' to confirm the schedule.', event.description]
    .filter(Boolean)
    .join(' ');
}
// Keep previously saved links and subscription identifiers stable after the split.
export const openNAChild = (date: string): string => (weekDay(date) === 3 ? wednesday.id : tuesday.id);
export const isCancelled = (c?: Change): c is { cancelled: true } => !!c && 'cancelled' in c && c.cancelled;
export function onDate(s: Series, date: string) {
  if (date < s.startDate || (s.until && date > s.until)) return false;
  return s.days.length === 0 ? s.startDate === date : s.days.includes(weekDay(date));
}
// The built-in handouts print a specific title, weekday, time and room. A staff
// upload may cover multiple days or special arrangements, so leave it alone.
function matchesHandout(e: Details, weekday: number) {
  if (!e.flyer) return true;
  const combined = e.flyer === '/flyers/open-na.pdf';
  const original = combined
    ? weekday === 3
      ? wednesday
      : tuesday
    : initialSchedule.find((entry) => entry.flyer === e.flyer);
  if (!original) return true;
  return (
    original.days.includes(weekday) &&
    (original.title === e.title || (combined && e.title === 'Open NA Meeting')) &&
    original.startTime === e.startTime &&
    original.endTime === e.endTime &&
    original.location === e.location
  );
}
/** Compare the regular schedule or the specific date in a staff preview with the printed details. */
export function handoutMismatch(s: Series, date?: string) {
  if (!date) {
    const days = s.days.length ? s.days : [weekDay(s.startDate)];
    return days.some((day) => !matchesHandout(s, day));
  }
  const change = s.changes[date];
  return !isCancelled(change) && !matchesHandout({ ...s, ...change }, weekDay(date));
}

export function occurrence(s: Series, date: string): Occurrence {
  const change = s.changes[date];
  const cancelled = isCancelled(change);
  const { title, description, location, startTime, endTime, flyer } = s;
  const event: Occurrence = {
    id: s.id,
    date,
    title,
    description,
    location,
    startTime,
    endTime,
    flyer,
    ...(s.tentative ? { tentative: true } : {}),
    ...(cancelled ? {} : change),
    cancelled,
  };
  if (event.flyer && (cancelled || !matchesHandout(event, weekDay(date)))) delete event.flyer;
  // The default Monday description repeats the room. Preserve any custom directions.
  if (
    event.id === monday.id &&
    event.location !== monday.location &&
    event.description === monday.description
  )
    event.description = 'Open AA discussion.';
  return event;
}
export function sortEvents(a: Occurrence, b: Occurrence) {
  return (
    a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.title.localeCompare(b.title)
  );
}
export function expand(records: Series[], from: string, to: string, includeCancelled = false) {
  const result: Occurrence[] = [];
  for (const s of records) {
    if (!s.published) continue;
    const first = from > s.startDate ? from : s.startDate;
    const limit = s.days.length ? s.until : s.startDate;
    const last = limit && limit < to ? limit : to;
    for (let day = first; day <= last; day = addDays(day, 1)) {
      if (!onDate(s, day)) continue;
      const event = occurrence(s, day);
      if (!event.cancelled || includeCancelled) result.push(event);
    }
  }
  return result.sort(sortEvents);
}
export function hasEnded(e: Occurrence, now = new Date()) {
  const end = e.endDate || e.date;
  if (e.allDay || !e.endTime) return today(now) > end;
  return now.getTime() >= wallTime(end, e.endTime).getTime();
}
export function eventPath(e: Occurrence) {
  return e.slug ? '/event/' + e.slug + '/' : '/event/?id=' + encodeURIComponent(e.id) + '&date=' + e.date;
}
export function seriesSummary(s: Series) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return s.days.length
    ? 'Every ' + new Intl.ListFormat('en').format(s.days.map((n) => days[n]!))
    : 'One-time event';
}
