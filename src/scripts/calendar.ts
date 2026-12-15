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
import { eventPath, type Series, type Occurrence } from '../lib/schedule';
import { allEvents } from '../lib/history';
import { loadSchedule, node, anchor, problem, eventList } from './events';

export async function startCalendar() {
  const content = document.querySelector<HTMLElement>('#calendar-content')!;
  const view = document.querySelector<HTMLElement>('#calendar')!.dataset.view!;
  const heading = document.querySelector<HTMLElement>('#period-name')!;
  const search = document.querySelector<HTMLInputElement>('#event-search')!;
  const date = document.querySelector<HTMLInputElement>('#jump')!;
  const status = document.querySelector<HTMLElement>('#search-summary')!;
  const params = new URLSearchParams(location.search);
  const period = params.get('period') || '';
  if (validDate(period)) {
    location.replace('/events/day/?date=' + period);
    return;
  }
  const monthParam = /^20\d{2}-(0[1-9]|1[0-2])$/.test(period) ? period + '-01' : '';
  const raw = monthParam || params.get('date') || params.get('tribe-bar-date') || '';
  let selected = validDate(raw) ? raw : today();

  const href = (mode: string, d: string) => {
    const p = new URLSearchParams({ date: d });

    return '/events/' + mode + '/?' + p.toString() + '#calendar';
  };
  const apple = document.querySelector<HTMLAnchorElement>('.subscribe-apple');
  if (apple) {
    const feed = 'webcal://' + location.host + '/events/calendar.ics';
    apple.href = feed;
    document.querySelector<HTMLAnchorElement>('.subscribe-google')!.href =
      'https://calendar.google.com/calendar/render?cid=' + encodeURIComponent(feed);
    document.querySelector<HTMLAnchorElement>('.subscribe-outlook')!.href =
      'https://outlook.live.com/owa/?path=/calendar/action/compose&rru=addsubscription&url=' +
      encodeURIComponent(feed) +
      '&name=Sparky%27s%20Place';
  }
  let series: Series[];
  try {
    series = await loadSchedule();
  } catch {
    content.replaceChildren(problem());
    document
      .querySelectorAll<HTMLButtonElement | HTMLInputElement>('.calendar-page input,.calendar-page button')
      .forEach((e) => (e.disabled = true));
    return;
  }

  function monthGrid(from: string, to: string, events: Occurrence[]) {
    const grid = node('div', 'month');
    for (const d of weekdays) grid.append(node('div', 'weekday', d.slice(0, 3)));
    const first = addDays(from, -weekDay(from));
    const last = addDays(to, 6 - weekDay(to));
    const current = today();
    for (let d = first; d <= last; d = addDays(d, 1)) {
      const cell = node('div', 'date-cell');
      if (d < from || d > to) cell.classList.add('outside');
      const dayEntries = events.filter((e) => e.date <= d && (e.endDate || e.date) >= d);
      const target = anchor(href('day', d), String(Number(d.slice(-2))), 'day-link');
      if (d === current) {
        cell.classList.add('current');
        target.setAttribute('aria-current', 'date');
      }
      target.setAttribute(
        'aria-label',
        dateLabel(d) +
          (dayEntries.length ? ', ' + dayEntries.length + ' event' + (dayEntries.length > 1 ? 's' : '') : ''),
      );
      cell.append(target);
      if (dayEntries.length) {
        cell.classList.add('has-events');
        for (const entry of dayEntries) {
          const event = anchor(eventPath(entry), '', 'grid-link');
          event.append(
            node('span', '', entry.allDay ? 'All day' : clockLabel(entry.startTime)),
            document.createTextNode(entry.title),
          );
          cell.append(event);
        }
      }
      grid.append(cell);
    }
    return grid;
  }
  function change(delta: number) {
    return view === 'month'
      ? shiftMonth(selected, delta)
      : addDays(selected, (view === 'day' ? 1 : 30) * delta);
  }
  function render(update = true) {
    date.value = selected;
    const from = view === 'month' ? firstOfMonth(selected) : selected;
    const to = view === 'month' ? lastOfMonth(selected) : view === 'list' ? addDays(selected, 29) : selected;
    const short = { month: 'short', day: 'numeric' } as const;
    heading.textContent =
      view === 'month'
        ? dateLabel(selected, { month: 'long', year: 'numeric' })
        : view === 'day'
          ? dateLabel(selected)
          : dateLabel(from, short) + ' – ' + dateLabel(to, { ...short, year: 'numeric' });
    const term = search.value.trim().toLowerCase();
    const visible = allEvents(
      series,
      view === 'month' ? addDays(from, -weekDay(from)) : from,
      view === 'month' ? addDays(to, 6 - weekDay(to)) : to,
    ).filter((e) => !term || [e.title, e.description, e.location].join(' ').toLowerCase().includes(term));
    const events = visible.filter((e) => e.date <= to && (e.endDate || e.date) >= from);
    const summary = events.length + ' event' + (events.length === 1 ? '' : 's') + ' in this period';
    status.textContent = summary;
    status.classList.toggle('sr-only', !term);
    content.replaceChildren();
    if (view === 'month') content.append(monthGrid(from, to, visible));
    const list = node('div', 'event-list');
    if (view === 'month' && events.length) list.classList.add('mobile-list');
    list.append(
      eventList(
        events,
        term
          ? 'No matching events in this period. Try another date or search.'
          : 'No events are scheduled for this period.',
      ),
    );
    if (!events.length && !term) {
      const next = allEvents(series, addDays(to, 1), addDays(to, 366))[0];
      if (next) list.append(anchor(eventPath(next), 'Next event · ' + dateLabel(next.date) + ' →', 'arrow'));
    }
    content.append(list);
    document
      .querySelectorAll<HTMLAnchorElement>('[data-switch]')
      .forEach((link) => (link.href = href(link.dataset.switch!, selected)));
    document
      .querySelectorAll<HTMLButtonElement>('[data-move]')
      .forEach((b) => (b.disabled = !validDate(change(Number(b.dataset.move)))));
    if (update) window.history.replaceState(null, '', href(view, selected));
  }
  document.querySelectorAll<HTMLButtonElement>('[data-move]').forEach(
    (el) =>
      (el.onclick = () => {
        selected = change(Number(el.dataset.move));
        render();
      }),
  );
  date.onchange = () => {
    if (validDate(date.value)) {
      selected = date.value;
      render();
    }
  };
  document.querySelector<HTMLButtonElement>('#today')!.onclick = () => {
    selected = today();
    render();
  };
  search.oninput = () => render(false);
  render(false);
}
