import {
  addDays,
  dateLabel,
  firstOfMonth,
  lastOfMonth,
  shiftMonth,
  today,
  validDate,
  weekDay,
  weekdays,
  clockLabel,
} from '../lib/dates';
import { eventPath, hasEnded, seriesSummary, type Series, type Occurrence } from '../lib/schedule';
import { allEvents } from '../lib/history';
import { loadSchedule, scheduleNote, node, anchor, problem, eventList, nextDisplayChange } from './events';

const weekdayNames = new Map<string, number>([
  ['tues', 2],
  ['weds', 3],
  ['thur', 4],
  ['thurs', 4],
]);
weekdays.forEach((day, index) => {
  const name = day.toLowerCase();
  for (const label of [name, name + 's', name.slice(0, 3)]) weekdayNames.set(label, index);
});

// Keep an implicit "today" distinct from a chosen date, which includes ended meetings.
function requestedDate(params: URLSearchParams) {
  const period = params.get('period') || '';
  if (/^20\d{2}-(0[1-9]|1[0-2])$/.test(period)) return period + '-01';
  const raw = params.get('date') || params.get('tribe-bar-date') || '';
  return validDate(raw) ? raw : undefined;
}

function href(mode: string, date?: string) {
  return '/events/' + mode + '/' + (date ? '?date=' + date : '') + '#calendar';
}

export async function startCalendar() {
  const content = document.querySelector<HTMLElement>('#calendar-content')!;
  const view = document.querySelector<HTMLElement>('#calendar')!.dataset.view!;
  const heading = document.querySelector<HTMLElement>('#period-name')!;
  const search = document.querySelector<HTMLInputElement>('#event-search')!;
  const date = document.querySelector<HTMLInputElement>('#jump')!;
  const feedback = document.querySelector<HTMLElement>('#jump-feedback')!;
  const status = document.querySelector<HTMLElement>('#search-summary')!;
  const shortcut = document.querySelector<HTMLAnchorElement>('#next-meeting');
  const legend = document.querySelector<HTMLElement>('.month-key');
  document.querySelector('#skip-grid')?.addEventListener('click', () => {
    const first = content.querySelector<HTMLElement>('.meeting h3 a, .meeting.canceled, .event-list .empty');
    if (first) {
      if (first.tagName !== 'A') first.tabIndex = -1;
      first.focus();
    }
  });
  const params = new URLSearchParams(location.search);
  const period = params.get('period') || '';
  if (validDate(period)) {
    location.replace(href('day', period));
    return;
  }
  let requested = requestedDate(params);
  // Keep subscription links on the verified public service, including during DNS changes.
  let series: Series[];
  try {
    series = await loadSchedule();
  } catch {
    // Keep the server's schedule available if the interactive refresh fails.
    if (content.querySelector('.server-list')) content.prepend(problem());
    else content.replaceChildren(problem());
    document
      .querySelectorAll<HTMLButtonElement | HTMLInputElement>('.calendar-page input,.calendar-page button')
      .forEach((e) => (e.disabled = true));
    return;
  }

  const summaries = new Map(series.map((record) => [record.id, seriesSummary(record)]));

  function monthGrid(from: string, to: string, events: Occurrence[], now: Date) {
    const grid = node('div', 'month');
    for (const d of weekdays) grid.append(node('div', 'weekday', d.slice(0, 3)));
    const first = addDays(from, -weekDay(from));
    const last = addDays(to, 6 - weekDay(to));
    const current = today(now);
    for (let d = first; d <= last; d = addDays(d, 1)) {
      const cell = node('div', 'date-cell');
      if (d < from || d > to) cell.classList.add('outside');
      const dayEntries = events.filter((e) => e.date <= d && (e.endDate || e.date) >= d);
      const finished = dayEntries.length > 0 && dayEntries.every((entry) => hasEnded(entry, now));
      const target = anchor(href('day', d), String(Number(d.slice(-2))), 'day-link');
      if (d === current) {
        cell.classList.add('current');
        target.setAttribute('aria-current', 'date');
      }
      const count = dayEntries.length;
      const canceled = dayEntries.filter((e) => e.cancelled).length;
      const label = count
        ? ', ' + count + (finished ? ' past' : '') + (count === 1 ? ' event' : ' events')
        : '';
      target.setAttribute(
        'aria-label',
        dateLabel(d) + label + (canceled ? ', ' + canceled + ' canceled' : ''),
      );
      cell.append(target);
      if (dayEntries.length) {
        cell.classList.add('has-events');
        cell.classList.toggle('past', finished);
        for (const entry of dayEntries) {
          const event = anchor(eventPath(entry), '', 'grid-link');
          const past = hasEnded(entry, now);
          const time = entry.cancelled
            ? 'Canceled'
            : (past ? 'Past · ' : entry.tentative ? 'Tentative · ' : '') +
              (entry.allDay ? 'All day' : clockLabel(entry.startTime));
          event.classList.toggle('canceled', !!entry.cancelled);
          event.classList.toggle('past', past);
          event.append(
            node(
              'span',
              '',
              time + (entry.location.includes('Suite 10-C') && !past && !entry.cancelled ? ' · 10-C' : ''),
            ),
            ' ' + entry.title,
            node('span', 'sr-only', ' on ' + dateLabel(d)),
          );
          cell.append(event);
        }
      }
      grid.append(cell);
    }
    return grid;
  }
  function change(delta: number) {
    const selected = requested ?? today();
    return view === 'month'
      ? shiftMonth(selected, delta)
      : addDays(selected, (view === 'day' ? 1 : 30) * delta);
  }
  let timer: number | undefined;
  function render() {
    const now = new Date();
    const selected = requested ?? today(now);
    date.value = selected;
    date.removeAttribute('aria-invalid');
    feedback.textContent = '';
    const from = view === 'month' ? firstOfMonth(selected) : selected;
    const to = view === 'month' ? lastOfMonth(selected) : view === 'list' ? addDays(selected, 29) : selected;
    const short = { month: 'short', day: 'numeric' } as const;
    const withYear = { ...short, year: 'numeric' } as const;
    const sameYear = from.slice(0, 4) === to.slice(0, 4);
    heading.textContent =
      view === 'month'
        ? dateLabel(selected, { month: 'long', year: 'numeric' })
        : view === 'day'
          ? dateLabel(selected)
          : dateLabel(from, sameYear ? short : withYear) + ' – ' + dateLabel(to, withYear);
    const term = search.value.trim().toLowerCase().replace(/\s+/g, ' ');
    const day = weekdayNames.get(term.replace(/^every /, '').replace(/\.$/, ''));
    const visible = allEvents(
      series,
      view === 'month' ? addDays(from, -weekDay(from)) : from,
      view === 'month' ? addDays(to, 6 - weekDay(to)) : to,
      true,
    ).filter((e) => {
      if (!term) return true;
      // A series can meet twice a week. A weekday query should match only that day's dates.
      if (day !== undefined) return weekDay(e.date) === day;
      return [e.title, e.description, e.location, summaries.get(e.id)].join(' ').toLowerCase().includes(term);
    });
    const upcomingOnly = view === 'list' && !requested;
    const events = visible.filter(
      (e) => e.date <= to && (e.endDate || e.date) >= from && (!upcomingOnly || !hasEnded(e, now)),
    );
    if (shortcut) {
      const next = events.find((e) => !e.cancelled && !hasEnded(e, now));
      shortcut.hidden = !next;
      if (next) {
        shortcut.href = eventPath(next);
        shortcut.textContent = 'Next event · ' + dateLabel(next.date, short);
        shortcut.setAttribute('aria-label', shortcut.textContent + ' · ' + next.title);
      }
    }
    const noun = events.length === 1 ? 'event' : 'events';
    status.textContent = events.length + (term ? ' matching ' : ' ') + noun + ' in this period';
    status.classList.toggle('sr-only', !term);
    if (legend) legend.hidden = !events.length;
    content.replaceChildren();
    if (view === 'month') content.append(monthGrid(from, to, visible, now));
    const list = node('div', 'event-list');
    if (view === 'month' && events.length) list.classList.add('mobile-list');
    list.append(
      eventList(
        events,
        term
          ? 'No matching events in this period. Try another date or search.'
          : upcomingOnly
            ? 'No upcoming events in the next 30 days.'
            : 'No events are scheduled for this period.',
      ),
    );
    if (!events.length && !term) {
      const next = allEvents(series, addDays(to, 1), addDays(to, 366))[0];
      if (next) list.append(anchor(eventPath(next), 'Next event · ' + dateLabel(next.date) + ' →', 'arrow'));
    }
    if (!events.length) {
      list.querySelector('.empty')?.append(' ', anchor('/resources/', 'Find other meetings in Resources'));
    }
    if (events.some((event) => !hasEnded(event, now))) content.append(scheduleNote(events, now));
    content.append(list);
    window.clearTimeout(timer);
    timer = window.setTimeout(render, nextDisplayChange(visible, now));
    document
      .querySelectorAll<HTMLAnchorElement>('[data-switch]')
      .forEach((link) => (link.href = href(link.dataset.switch!, requested)));
    document
      .querySelectorAll<HTMLButtonElement>('[data-move]')
      .forEach((b) => (b.disabled = !validDate(change(Number(b.dataset.move)))));
  }

  function navigate(day?: string) {
    requested = day;
    const target = href(view, day);
    if (target !== location.pathname + location.search + location.hash) {
      // Only write the period. Search terms stay in the current page.
      history.pushState(null, '', target);
    }
    render();
  }
  window.addEventListener('popstate', () => {
    requested = requestedDate(new URLSearchParams(location.search));
    render();
  });
  document
    .querySelectorAll<HTMLButtonElement>('[data-move]')
    .forEach((el) => (el.onclick = () => navigate(change(Number(el.dataset.move)))));
  date.onchange = () => {
    if (validDate(date.value)) {
      navigate(date.value);
    } else {
      date.setAttribute('aria-invalid', 'true');
      feedback.textContent = 'Choose a date from 2000 through 2099. The schedule has not changed.';
    }
  };
  document.querySelector<HTMLButtonElement>('#today')!.onclick = () => navigate();
  search.oninput = render;
  render();
}
