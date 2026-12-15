import { addDays, today, weekDay, weekdays } from './dates';
import { hasEnded, type Occurrence } from './schedule';

// Recognize common weekday spellings without guessing at names or other search terms.
const weekdayNames = new Map<string, number>([
  ['tues', 2],
  ['tusday', 2],
  ['teusday', 2],
  ['weds', 3],
  ['wensday', 3],
  ['wednsday', 3],
  ['wedsday', 3],
  ['thur', 4],
  ['thurs', 4],
  ['thrusday', 4],
  ['saterday', 6],
  ['satrday', 6],
  ['saturdy', 6],
]);
weekdays.forEach((day, index) => {
  const name = day.toLowerCase();
  weekdayNames.set(name, index);
  weekdayNames.set(name.slice(0, 3), index);
});

type Match = (event: Occurrence) => boolean;

/** Build one private filter per keystroke. Never infer a fellowship from an old series ID. */
export function calendarSearch(input: string, now: Date, summaries: ReadonlyMap<string, string>): Match {
  const query = input.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!query) return () => true;
  const words = query
    .replace(/\balcoholics(?: anonymous)?\b/g, 'aa')
    .replace(/\bnarcotics(?: anonymous)?\b/g, 'na')
    .replace(/\b([an])\.a\b\.?/g, '$1a')
    .replace(/^every /, '')
    .split(' ');
  const filters: Match[] = [];
  const rest: string[] = [];
  for (const word of words) {
    const token = word.replace(/\.$/, '');
    const weekday = weekdayNames.get(token.replace(/days$/, 'day'));
    if (weekday !== undefined) {
      filters.push((event) => weekDay(event.date) === weekday);
    } else if (token === 'today' || token === 'tomorrow' || token === 'tonight') {
      const day = token === 'tomorrow' ? addDays(today(now), 1) : today(now);
      filters.push((event) => event.date <= day && (event.endDate || event.date) >= day);
      if (token === 'tonight') {
        // Only timed evening meetings in Riverside that have not ended.
        filters.push((event) => !event.allDay && event.startTime >= '17:00' && !hasEnded(event, now));
      }
    } else if (token === 'aa' || token === 'na') {
      const fellowship =
        token === 'aa' ? /\b(?:a\.?a|alcoholics anonymous)\b/i : /\b(?:n\.?a|narcotics anonymous)\b/i;
      filters.push((event) => fellowship.test(event.title) || fellowship.test(event.description));
    } else {
      rest.push(word);
    }
  }
  // Preserve the original phrase search unless a recognized filter is present.
  const terms = filters.length ? rest : [query];
  return (event) => {
    if (!filters.every((matches) => matches(event))) return false;
    if (!terms.length) return true;
    const text = [event.title, event.description, event.location, summaries.get(event.id)]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  };
}
