import { venue } from '../data/site.js';
import { addDays, wallTime, weekDay, today } from './dates.js';

export type Details = {
  title: string;
  startTime: string;
  endTime?: string;
  description: string;
  location: string;
  flyer?: string;
};
export type Change = { cancelled: true } | Partial<Details>;
export type Series = Details & {
  id: string;
  startDate: string;
  days: number[];
  until?: string;
  changes: Record<string, Change>;
  published: boolean;
};
export type Occurrence = Details & {
  id: string;
  date: string;
  endDate?: string;
  slug?: string;
  allDay?: boolean;
  cancelled?: boolean;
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
export const openNA: Series = {
  id: 'open-na',
  title: 'Open NA Meeting',
  description:
    'An open Narcotics Anonymous meeting. Children are welcome. The meeting is wheelchair accessible.',
  location: venue,
  startDate: '2026-12-15',
  days: [2, 3],
  startTime: '19:00',
  endTime: '20:00',
  flyer: '/flyers/open-na.pdf',
  changes: {},
  published: true,
};
export const initialSchedule: Series[] = [saturday, openNA];
export const isCancelled = (c?: Change): c is { cancelled: true } => !!c && 'cancelled' in c && c.cancelled;
export function onDate(s: Series, date: string) {
  if (date < s.startDate || (s.until && date > s.until)) return false;
  return s.days.length === 0 ? s.startDate === date : s.days.includes(weekDay(date));
}
export function occurrence(s: Series, date: string): Occurrence {
  const change = s.changes[date];
  const cancelled = isCancelled(change);
  const { title, description, location, startTime, endTime, flyer } = s;
  return {
    id: s.id,
    date,
    title,
    description,
    location,
    startTime,
    endTime,
    flyer,
    ...(cancelled ? {} : change),
    cancelled,
  };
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
