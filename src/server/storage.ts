import { addDays, weekDay } from '../lib/dates.js';
import { initialSchedule, openNAChild, tuesday, wednesday, type Series } from '../lib/schedule.js';
import { revisionSchema, seriesSchema, type Editable } from '../lib/model.js';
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

// Only errors in the stored content can be isolated. A failed provider read is
// not evidence that a particular meeting is malformed.
export function storedSeries(key: string, bytes: Uint8Array): Series | null {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
  const parsed = seriesSchema.safeParse(value);
  return parsed.success && key === keyFor(parsed.data.id) ? parsed.data : null;
}

export async function readSchedule(store: Bucket) {
  const keys = await store.list('series/');
  const rows = await Promise.all(
    keys.map(async (key) => {
      const data = await store.read(key);
      if (!data || !revisionSchema.safeParse(data.revision).success)
        throw new Error('Missing calendar record or revision');
      const record = storedSeries(key, data.bytes);
      return { key, record, revision: data.revision };
    }),
  );
  const saved = new Map<string, Editable>();
  const unreadable = new Set<string>();
  for (const { key, record, revision } of rows) {
    if (record) saved.set(record.id, { record, revision });
    else unreadable.add(key);
  }
  const legacy = saved.get(legacyNAId)?.record;
  saved.delete(legacyNAId);
  const entries: Editable[] = [];
  for (const record of initialSchedule) {
    // A damaged file still occupies its key. Never reconstruct it from a
    // default, or from a parent that predates a weekday's own edits.
    if (unreadable.has(keyFor(record.id))) continue;
    const stored = saved.get(record.id);
    if (stored) {
      saved.delete(record.id);
      entries.push(stored);
      continue;
    }
    if (record.id === tuesday.id || record.id === wednesday.id) {
      if (unreadable.has(keyFor(legacyNAId))) continue;
      if (legacy) {
        // The first independent child save is insert-only.
        entries.push({ record: splitNA(legacy, record), revision: null });
        continue;
      }
    }
    entries.push({ record, revision: null });
  }
  return { entries: [...entries, ...saved.values()], unreadable: [...unreadable].sort() };
}

// Offline restoration must never report success with a partial snapshot.
export async function schedule(store: Bucket): Promise<Editable[]> {
  const { entries, unreadable } = await readSchedule(store);
  if (unreadable.length) throw new Error('Incomplete calendar');
  return entries;
}
