import { primary } from './hosting.js';
import { addDays, today, wallTime } from './dates.js';
import {
  eventPath,
  expand,
  openNAChild,
  publicDescription,
  type Occurrence,
  type Series,
} from './schedule.js';

const stamp = (time: Date) => time.toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
const escapeText = (s: string) =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[;,]/g, '\\$&');
function fold(line: string) {
  let folded = '',
    count = 0;
  for (const char of line) {
    const n = char.codePointAt(0)!;
    const bytes = n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
    if (count + bytes > 75) {
      folded += '\r\n ';
      count = 1;
    }
    folded += char;
    count += bytes;
  }
  return folded;
}
function dates(e: Occurrence) {
  const day = e.date;
  if (e.allDay) return [day.replaceAll('-', ''), addDays(e.endDate || day, 1).replaceAll('-', '')];
  const start = stamp(wallTime(day, e.startTime));
  const end = e.endTime ? stamp(wallTime(e.endDate || day, e.endTime)) : start;
  // An older record may contain a skipped local time on a spring-forward day.
  // Never send a backwards interval to an importing calendar.
  return [start, end < start ? start : end];
}
export function googleEvent(e: Occurrence) {
  return (
    'https://calendar.google.com/calendar/render?' +
    new URLSearchParams({
      action: 'TEMPLATE',
      text: e.title,
      dates: dates(e).join('/'),
      location: e.location,
      details: publicDescription(e) + '\n' + primary + eventPath(e),
    })
  );
}
export function calendarFile(events: Occurrence[], now = new Date()) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sparkys Place//Meetings//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Sparky’s Place',
  ];
  for (const e of events) {
    const [start, end] = dates(e);
    const dtype = e.allDay ? ';VALUE=DATE' : '';
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + (e.id === openNAChild(e.date) ? 'open-na' : e.id) + '-' + e.date + '@sparkys-place.com',
      'DTSTAMP:' + stamp(now),
      'DTSTART' + dtype + ':' + start,
    );
    if (end !== start) lines.push('DTEND' + dtype + ':' + end);
    lines.push(
      'SUMMARY:' + escapeText(e.title),
      ...(e.cancelled
        ? ['DESCRIPTION:This meeting has been canceled.']
        : [
            'LOCATION:' + escapeText(e.location),
            'DESCRIPTION:' +
              escapeText([publicDescription(e), e.flyer ? primary + e.flyer : ''].filter(Boolean).join('\n')),
          ]),
      'URL:' + primary + eventPath(e),
      'STATUS:' + (e.cancelled ? 'CANCELLED' : e.tentative ? 'TENTATIVE' : 'CONFIRMED'),
      'END:VEVENT',
    );
  }
  return lines.concat('END:VCALENDAR', '').map(fold).join('\r\n');
}
export function feed(records: Series[], now = new Date()) {
  const d = today(now);
  return calendarFile(expand(records, addDays(d, -30), addDays(d, 366), true), now);
}
