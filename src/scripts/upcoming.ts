import { scheduleNote, node, eventList, loadSchedule, problem, nextDisplayChange } from './events';
import { eventPath, expand, hasEnded, initialSchedule, type Occurrence } from '../lib/schedule';
import { addDays, clockLabel, dateLabel, today, weekDay } from '../lib/dates';

export function startUpcoming() {
  const box = document.querySelector<HTMLElement>('#upcoming')!;
  const link = document.querySelector<HTMLAnchorElement>('.soonest')!;
  const next = document.querySelector<HTMLElement>('#next-date')!;
  const group = document.querySelector<HTMLElement>('#next-group')!;
  const context = document.querySelector<HTMLElement>('#next-context')!;
  const status = document.querySelector<HTMLElement>('#upcoming-status')!;
  const heading = document.querySelector<HTMLElement>('#meetings-title')!;
  let rendered = false;
  let generation = 0;
  let timer: number | undefined;

  // A return from another tab rechecks dates, often without changing a single row.
  // Preserve links, focus and reading position in that case.
  function update(content: DocumentFragment | HTMLElement, failed = false) {
    const proposed = box.cloneNode(false) as HTMLElement;
    proposed.append(content);
    if (box.isEqualNode(proposed)) return;
    const focus = document.activeElement;
    const focusedLink = focus instanceof HTMLAnchorElement && box.contains(focus) ? focus.href : null;
    box.replaceChildren(...Array.from(proposed.childNodes));
    if (focusedLink) {
      const replacement = Array.from(box.querySelectorAll('a')).find((a) => a.href === focusedLink);
      (replacement ?? heading).focus({ preventScroll: true });
    }
    if (failed) status.textContent = 'Could not refresh meetings. Please call for the latest schedule.';
    else if (rendered) status.textContent = 'Upcoming meetings updated.';
    rendered = true;
  }

  function setNext(href: string, when: string, title: string, details: string) {
    if (link.getAttribute('href') !== href) link.href = href;
    if (next.textContent !== when) next.textContent = when;
    if (group.textContent !== title) group.textContent = title;
    if (context.textContent !== details) context.textContent = details;
  }

  function present(first?: Occurrence) {
    if (!first) {
      setNext('/events/list/#calendar', 'See upcoming dates and times', '', '');
      return;
    }
    const day = dateLabel(first.date, { weekday: 'short', month: 'short', day: 'numeric' });
    const meeting = initialSchedule.some((s) => s.id === first.id) || /\bmeeting\b/i.test(first.title);
    const start = first.allDay ? ' · All day' : ' at ' + clockLabel(first.startTime);
    const when = (meeting ? 'Next meeting' : 'Up next') + ' · ' + day + start;
    const room = first.location.match(/\bSuite [A-Za-z0-9-]+\b/i)?.[0];
    setNext(
      eventPath(first),
      when + (room ? ' · ' + room : ''),
      (first.tentative ? 'Tentative · ' : '') + first.title,
      ' · Pacific time' + (first.location ? ' · ' + first.location : ''),
    );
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
      const content = document.createDocumentFragment();
      for (const e of expand(records, day, addDays(day, 6), true)) {
        if (!e.cancelled || hasEnded(e, now)) continue;
        content.append(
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
      content.append(
        eventList(
          entries,
          'No upcoming dates are posted. Please call us to confirm the next meeting.',
          records,
        ),
      );

      if (entries.length) content.append(scheduleNote(entries, now));
      update(content);
      timer = window.setTimeout(
        () => {
          if (!document.hidden) void refresh();
        },
        nextDisplayChange(entries, now),
      );
    } catch {
      if (request !== generation) return;
      present();
      update(problem(), true);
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
