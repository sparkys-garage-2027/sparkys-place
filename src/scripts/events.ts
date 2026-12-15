import { site, venue } from '../data/site';
import { dateLabel, timeLabel, wallTime, today, addDays } from '../lib/dates';
import {
  eventPath,
  hasEnded,
  initialSchedule,
  monday,
  tuesday,
  wednesday,
  saturday,
  seriesSummary,
  type Occurrence,
  type Series,
} from '../lib/schedule';

export function node<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}
export function anchor(href: string, label: string, cls = '') {
  const a = node('a', cls, label);
  a.href = href;
  return a;
}
export function scheduleNote(events: Occurrence[], now: Date) {
  const note = node('p', 'schedule-note');
  if (events.some((e) => e.tentative && !e.cancelled && !hasEnded(e, now))) {
    note.append(
      'For tentative dates, call ',
      anchor(site.phoneLink, site.phone),
      ' to confirm before you come.',
    );
  } else {
    note.append('For last-minute schedule changes, call ', anchor(site.phoneLink, site.phone), '.');
  }
  return note;
}
export function problem(message = 'We couldn’t load the calendar. Please call to confirm the next meeting.') {
  const el = node('p', 'note', message + ' ');
  el.append(anchor(site.phoneLink, site.phone));
  return el;
}
// Refresh the display at a real boundary in Riverside. Never poll the server on a minute timer.
export function nextDisplayChange(entries: Occurrence[], now: Date) {
  const day = today(now);
  let wake = +wallTime(addDays(day, 1), '00:00');
  for (const item of entries) {
    if (item.endTime && !item.allDay && (item.endDate || item.date) === day) {
      const end = +wallTime(day, item.endTime);
      if (end > +now) wake = Math.min(wake, end);
    }
  }
  return Math.max(1000, wake - +now);
}

export async function loadSchedule(): Promise<Series[]> {
  if (document.body.dataset.host === 'static') return initialSchedule;
  const response = await fetch(
    document.body.dataset.host === 'vercel' ? '/api/site/?action=calendar' : '/api/site?action=calendar',
    {
      signal: AbortSignal.timeout(9000),
      cache: 'no-store',
    },
  );
  if (!response.ok) throw Error('Could not load calendar');
  return (await response.json()).series;
}
// Do not infer a fellowship from a title or carry a label over to staff-edited descriptions.
const audience = new Map([
  [monday.description, 'Open AA'],
  [tuesday.description, 'Open NA'],
  [wednesday.description, 'Open NA'],
  [saturday.description, 'All recovery'],
]);

export function eventList(
  entries: Occurrence[],
  empty = 'No events are scheduled for these dates.',
  records?: Series[],
) {
  const result = document.createDocumentFragment();
  if (!entries.length) {
    result.append(node('p', 'empty', empty));
    return result;
  }
  const now = new Date();
  for (const e of entries) {
    const past = hasEnded(e, now);
    const row = node('article', 'meeting');
    row.classList.toggle('past', past);
    const date = node('time', 'day-box');
    date.dateTime = e.date;
    date.append(
      node('span', '', dateLabel(e.date, { month: 'short' })),
      node('b', '', String(Number(e.date.slice(-2)))),
    );
    date.setAttribute('aria-label', dateLabel(e.date));
    const body = node('div', 'meeting-body');
    const when = dateLabel(e.date, { weekday: 'long' });
    const time = e.allDay
      ? 'All day'
      : timeLabel(e.startTime, e.endTime).replace(/\u00a0(AM|PM) – (?=\d+:\d+\u00a0\1$)/, ' – ');
    if (e.cancelled) {
      row.classList.add('canceled');
      body.append(node('div', 'meeting-time', 'Canceled · ' + when + ' · ' + time), node('h3', '', e.title));
      row.append(date, body);
      result.append(row);
      continue;
    }
    const title = node('h3');
    const target = anchor(eventPath(e), e.title);
    const label = !past && e.location ? 'Details & directions' : 'Event details';
    target.append(node('span', 'sr-only', ' · ' + label + ' on ' + dateLabel(e.date)));
    title.append(target);
    // The title link covers the row. Keep the visible cue inside that hit area and out of the tab order.
    const links = node('div', 'meeting-links');
    const cue = node('span', 'meeting-action', label + ' →');
    cue.setAttribute('aria-hidden', 'true');
    links.append(cue);
    const series = records?.find((s) => s.id === e.id);
    const weekday = series?.days.length === 1 && !series.changes[e.date] ? seriesSummary(series) : when;
    const whenLabel =
      e.endDate && e.endDate !== e.date
        ? dateLabel(e.date, { month: 'short', day: 'numeric' }) +
          ' – ' +
          dateLabel(e.endDate, { month: 'short', day: 'numeric' })
        : weekday;
    body.append(
      node(
        'div',
        'meeting-time',
        (past ? 'Past · ' : e.tentative ? 'Tentative · ' : '') + whenLabel + '  ·  ' + time,
      ),
      title,
    );
    // The homepage already shows the center's address. Preserve complete directions for other locations.
    const where =
      series && e.location === venue
        ? 'Sparky’s Place · Suite 10-E'
        : series && e.location === monday.location
          ? 'Sparky’s Garage · Suite 10-C (next door)'
          : e.location;
    const group = audience.get(e.description);
    if (where || group) {
      const place = node('p', 'meeting-where');
      const parts = [group, where]
        .filter(Boolean)
        .join(' · ')
        .split(/(Suite 10-[CE]\b)/);
      parts.forEach((part, i) => place.append(i % 2 ? node('span', 'suite', part) : part));
      body.append(place);
    }
    row.append(date, body, links);
    if (e.flyer) {
      const flyer = anchor(e.flyer, 'View flyer', 'flyer-link');
      flyer.target = '_blank';
      flyer.rel = 'noopener noreferrer';
      flyer.setAttribute(
        'aria-label',
        'View flyer for ' + e.title + ' on ' + dateLabel(e.date) + ' (opens in new tab)',
      );
      links.append(flyer);
    }
    result.append(row);
  }
  return result;
}
