import history from '../data/history.json' with { type: 'json' };
import { expand, sortEvents, type Occurrence, type Series, saturday } from './schedule.js';

export const legacy: Occurrence[] = history;
const past = legacy.filter((event) => event.id !== saturday.id);
export function allEvents(series: Series[], from: string, to: string, includeCancelled = false) {
  const dates = expand(series, from, to, includeCancelled);
  return dates.concat(past.filter((e) => (e.endDate || e.date) >= from && e.date <= to)).sort(sortEvents);
}
