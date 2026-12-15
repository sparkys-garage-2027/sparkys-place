import type { Series } from '../lib/schedule.js';
import { saturday } from '../lib/schedule.js';
import type { Editable } from '../lib/model.js';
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
export async function schedule(store: Bucket): Promise<Editable[]> {
  const keys = await store.list('series/');
  const found = await Promise.all(
    keys.map(async (key) => {
      const data = await store.read(key);
      if (!data) return null;
      return { record: decode<Series>(data.bytes), revision: data.revision };
    }),
  );
  const records: Editable[] = found.filter((item) => item !== null);
  if (!records.some((entry) => entry.record.id === saturday.id))
    records.unshift({ record: saturday, revision: null });
  return records;
}
