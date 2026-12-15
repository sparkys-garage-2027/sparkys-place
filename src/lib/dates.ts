import { TZDate } from '@date-fns/tz';
export const zone = 'America/Los_Angeles';
export const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const dayMs = 86400000;

const localCalendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: zone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
/** Local dates are ISO strings. Gregorian arithmetic uses UTC as a neutral counter. */
export function today(now = new Date()): string {
  const parts = localCalendar.formatToParts(now);
  return ['year', 'month', 'day'].map((key) => parts.find((p) => p.type === key)?.value).join('-');
}
export const validDate = (s: string) =>
  /^20\d{2}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
export const addDays = (s: string, n: number) =>
  new Date(Date.parse(s) + n * dayMs).toISOString().slice(0, 10);
export const weekDay = (s: string) => new Date(s).getUTCDay();
export const firstOfMonth = (s: string) => s.slice(0, 7) + '-01';
export function shiftMonth(s: string, n: number) {
  const date = new Date(firstOfMonth(s));
  date.setUTCMonth(date.getUTCMonth() + n);
  return date.toISOString().slice(0, 10);
}
export const lastOfMonth = (s: string) => addDays(shiftMonth(s, 1), -1);

export function wallTime(day: string, clock: string): Date {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const [h, min] = clock.split(':').map(Number) as [number, number];
  return new Date(+new TZDate(y, m - 1, d, h, min, 0, 0, zone));
}
const formatters = new Map<string, Intl.DateTimeFormat>();
export function dateLabel(
  day: string,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
): string {
  const key = JSON.stringify(options);
  if (!formatters.has(key))
    formatters.set(key, new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }));
  return formatters.get(key)!.format(new Date(day));
}
export function clockLabel(t: string) {
  const hr = Number(t.slice(0, 2));
  return String(hr % 12 || 12) + t.slice(2, 5) + (hr < 12 ? ' AM' : ' PM');
}
export function timeLabel(start: string, end?: string) {
  return end ? clockLabel(start) + ' – ' + clockLabel(end) : clockLabel(start);
}
export const daysBetween = (start: string, end: string) => (Date.parse(end) - Date.parse(start)) / dayMs;
