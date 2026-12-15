import { site } from '../data/site';
import { dateLabel, timeLabel } from '../lib/dates';
import {
  eventPath,
  hasEnded,
  initialSchedule,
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
export function problem(message = 'We couldn’t load the calendar. Please call to confirm the next meeting.') {
  const el = node('p', 'note', message + ' ');
  el.append(anchor(site.phoneLink, site.phone));
  return el;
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
    const time = e.allDay ? 'All day' : timeLabel(e.startTime, e.endTime);
    const title = node('h3');
    const target = anchor(eventPath(e), e.title);
    const action = node(
      'span',
      'meeting-action',
      !past && e.location ? 'Details & directions' : 'Event details',
    );
    const arrow = node('span', '', ' →');
    arrow.setAttribute('aria-hidden', 'true');
    action.append(arrow);
    target.append(' ', action, node('span', 'sr-only', ' on ' + dateLabel(e.date)));
    title.append(target);
    const series = records?.find((s) => s.id === e.id);
    const label = series?.days.length === 1 && !series.changes[e.date] ? seriesSummary(series) : when;
    body.append(node('div', 'meeting-time', (past ? 'Past · ' : '') + label + '  ·  ' + time), title);
    if (series && e.description) body.append(node('p', 'meeting-intro', e.description));
    if (e.location) body.append(node('p', 'meeting-where', e.location));
    row.append(date, body);
    if (e.flyer) {
      const flyer = anchor(e.flyer, 'View flyer', 'flyer-link');
      flyer.target = '_blank';
      flyer.rel = 'noopener noreferrer';
      flyer.setAttribute(
        'aria-label',
        'View flyer for ' + e.title + ' on ' + dateLabel(e.date) + ' (opens in new tab)',
      );
      row.append(flyer);
    }
    const more = anchor(eventPath(e), '→', 'meeting-arrow');
    more.setAttribute('aria-hidden', 'true');
    more.tabIndex = -1;
    row.append(more);
    result.append(row);
  }
  return result;
}
