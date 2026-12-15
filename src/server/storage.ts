import { addDays, weekDay } from '../lib/dates.js';
import { initialSchedule, openNAChild, tuesday, wednesday, type Series } from '../lib/schedule.js';
import { seriesSchema, type Editable } from '../lib/model.js';
export type Stored = { bytes: Uint8Array; revision: string };
export interface Bucket {
  read(key: string): Promise<Stored | null>;
  write(key: string, data: Uint8Array, revision: string | null, ttlDays?: number): Promise<boolean>;
  list(prefix: string): Promise<string[]>;
  remove(key: string): Promise<void>;
}
export const encode = (data: unknown) => new TextEncoder().encode(JSON.stringify(data));
export const decode = <T>(bytes: Uint8Array) => JSON.parse(new TextDecoder().decode(bytes)) as T;
export const keyFor = (id: string) => 'series/' + id + '.json';
export const legacyNAId = 'open-na';
const originalDescription =
  'An open Narcotics Anonymous meeting. Children are welcome. The meeting is wheelchair accessible.';

// Keep the combined file as a read-only source until each weekday has its own saved record.
export function splitNA(source: Series, child: Series): Series {
  const belongs = (date: string) => openNAChild(date) === child.id;
  const first = (day: number) => addDays(source.startDate, (day + 7 - weekDay(source.startDate)) % 7);
  const days = source.days.filter((day) => belongs(first(day)));
  const occurs = source.days.length
    ? days.some((day) => !source.until || first(day) <= source.until)
    : belongs(source.startDate);
  // A removed weekday or a short date range must never cause an additional meeting to appear.
  if (!occurs) return { ...child, published: false };

  const record = {
    ...source,
    id: child.id,
    days,
    changes: Object.fromEntries(Object.entries(source.changes).filter(([date]) => belongs(date))),
  };
  if (source.title === 'Open NA Meeting') record.title = child.title;
  if (source.flyer === '/flyers/open-na.pdf') record.flyer = child.flyer;
  if (
    source.description === originalDescription ||
    source.description === originalDescription + ' Call 951-324-1032 to confirm the end time.'
  )
    record.description = child.description;
  return record;
}

export async function schedule(store: Bucket): Promise<Editable[]> {
  const keys = await store.list('series/');
  const records = await Promise.all(
    keys.map(async (key) => {
      const data = await store.read(key);
      if (!data) throw new Error('Missing calendar record');
      const record = seriesSchema.parse(decode<unknown>(data.bytes));
      if (key !== keyFor(record.id)) throw new Error('Mismatched calendar record');
      return { record, revision: data.revision };
    }),
  );
  const saved = new Map(records.map((entry) => [entry.record.id, entry]));
  const legacy = saved.get(legacyNAId)?.record;
  saved.delete(legacyNAId);
  const defaults = initialSchedule.map((record) => {
    const stored = saved.get(record.id);
    saved.delete(record.id);
    if (stored) return stored;
    // Never reuse the parent's revision for a different key. First save is insert-only.
    if (legacy && (record.id === tuesday.id || record.id === wednesday.id))
      return { record: splitNA(legacy, record), revision: null };
    return { record, revision: null };
  });
  return [...defaults, ...saved.values()];
}
