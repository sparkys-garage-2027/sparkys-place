import { scheduleNote, node, eventList, loadSchedule, problem, nextDisplayChange } from './events';
import { eventPath, expand, hasEnded, initialSchedule, type Occurrence } from '../lib/schedule';
import { addDays, clockLabel, dateLabel, today, weekDay } from '../lib/dates';

export function startUpcoming() {
  const box = document.querySelector<HTMLElement>('#upcoming')!;
  const link = document.querySelector<HTMLAnchorElement>('.soonest')!;
  const next = document.querySelector<HTMLElement>('#next-date')!;
  const group = document.querySelector<HTMLElement>('#next-group')!;
  const context = document.querySelector<HTMLElement>('#next-context')!;
  let generation = 0;
  let timer: number | undefined;

  function present(first?: Occurrence) {
    if (!first) {
      context.textContent = '';
      link.href = '/events/list/#calendar';
      next.textContent = 'See upcoming dates and times';
      group.textContent = '';
      return;
    }
    const day = dateLabel(first.date, { weekday: 'short', month: 'short', day: 'numeric' });
    const meeting = initialSchedule.some((s) => s.id === first.id) || /\bmeeting\b/i.test(first.title);
    const start = first.allDay ? ' · All day' : ' at ' + clockLabel(first.startTime);
    const when = (meeting ? 'Next meeting' : 'Up next') + ' · ' + day + start;
    const room = first.location.match(/\bSuite [A-Za-z0-9-]+\b/i)?.[0];
    next.textContent = when + (room ? ' · ' + room : '');
    group.textContent = (first.tentative ? 'Tentative · ' : '') + first.title;
    context.textContent = ' · Pacific time' + (first.location ? ' · ' + first.location : '');
    link.href = eventPath(first);
  }

  async function refresh() {
    const request = ++generation;
    window.clearTimeout(timer);
    try {
      const records = await loadSchedule();
      if (request !== generation) return;
      const now = new Date();
      const day = today(now);
      const seen = new Set<string>();
      const entries: Occurrence[] = [];
      const notices = document.createDocumentFragment();
      for (const e of expand(records, day, addDays(day, 6), true)) {
        if (!e.cancelled || hasEnded(e, now)) continue;
        notices.append(
          node('p', 'schedule-note canceled', 'Canceled · ' + dateLabel(e.date) + ' · ' + e.title),
        );
      }
      for (const event of expand(records, day, addDays(day, 365))) {
        const key = event.id + ':' + weekDay(event.date);
        if (seen.has(key) || hasEnded(event, now)) continue;
        entries.push(event);
        seen.add(key);
        if (entries.length === 4) break;
      }

      present(entries[0]);
      box.replaceChildren(
        notices,
        eventList(
          entries,
          'No upcoming dates are posted. Please call us to confirm the next meeting.',
          records,
        ),
      );

      if (entries.length) box.append(scheduleNote(entries, now));
      timer = window.setTimeout(
        () => {
          if (!document.hidden) void refresh();
        },
        nextDisplayChange(entries, now),
      );
    } catch {
      if (request !== generation) return;
      present();
      box.replaceChildren(problem());
    }
  }
  void refresh();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void refresh();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) void refresh();
  });
}
