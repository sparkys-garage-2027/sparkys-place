// Local, offline restore drill. The only writable store is a fresh in-memory fixture.
import { readFile, stat } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { handout } from '../src/build/meeting-flyers';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { fileType, maxFile, seriesSchema } from '../src/lib/model';
import { isCancelled, monday, tuesday, wednesday } from '../src/lib/schedule';
import { digest } from '../src/server/auth';
import { retiredFlyer } from '../src/server/retired';
import { encode, keyFor, schedule, legacyNAId, splitNA } from '../src/server/storage';
import { service } from '../src/server/service';
import { fixtures } from '../tests/support';

const snapshot = z.strictObject({
  format: z.literal('sparkys-place-calendar-v1'),
  savedAt: z.iso.datetime(),
  series: z.array(seriesSchema).min(1),
});

export async function rehearse(data: unknown, loadFile: (name: string) => Promise<Uint8Array>) {
  const parsed = snapshot.safeParse(data);
  if (!parsed.success) throw Error('Expected a valid calendar export.');
  const { series } = parsed.data;
  const { store } = fixtures();
  const flyers = new Set<string>();
  for (const record of series) {
    if (!(await store.write(keyFor(record.id), encode(record), null))) throw Error('Duplicate series.');
    if (record.flyer) flyers.add(record.flyer);
    for (const change of Object.values(record.changes))
      if (!isCancelled(change) && change.flyer) flyers.add(change.flyer);
  }
  const expected = new Map(series.map((record) => [record.id, record]));
  const legacy = expected.get(legacyNAId);
  if (legacy) {
    expected.delete(legacyNAId);
    if (!expected.has(monday.id)) expected.set(monday.id, monday);
    for (const child of [tuesday, wednesday]) {
      if (!expected.has(child.id)) expected.set(child.id, splitNA(legacy, child));
    }
    for (const record of expected.values()) if (record.flyer) flyers.add(record.flyer);
  }
  for (const path of flyers) {
    if (path.startsWith('/flyers/')) {
      if (fileType(await handout(path)) !== 'pdf') throw Error('Missing built-in flyer.');
      continue;
    }
    // The schema permits only a content hash and a known extension for uploaded files.
    const filename = path.slice('/api/site?action=flyer&file='.length);
    const bytes = await loadFile(filename);
    if (filename !== digest(bytes) + '.' + fileType(bytes) || retiredFlyer(filename))
      throw Error('A flyer does not match its backup.');
    await store.write('flyers/' + filename, bytes, null);
  }
  const restored = await schedule(store);
  if (
    restored.length !== expected.size ||
    restored.some(({ record }) => !isDeepStrictEqual(record, expected.get(record.id)))
  )
    throw Error('Unexpected series. Check the release used for this export.');
  const local = (action: string) =>
    service(new Request('https://offline.invalid/api/site?action=' + action), { store });
  const visible = restored.filter(({ record }) => record.published).map(({ record }) => record);
  const calendar = await local('calendar');
  const subscription = await local('feed');
  if (
    !calendar.ok ||
    !subscription.ok ||
    !isDeepStrictEqual(await calendar.json(), { series: visible }) ||
    !(await subscription.text()).startsWith('BEGIN:VCALENDAR')
  )
    throw Error('Restored calendar failed its visitor check.');
  return { series: restored.length, published: visible.length, flyers: flyers.size };
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const [, , source, folder] = process.argv;
  try {
    if (!source || (await stat(source)).size > 32 * 1024 * 1024) throw Error();
    const summary = await rehearse(JSON.parse(await readFile(source, 'utf8')), async (filename) => {
      if (!folder) throw Error();
      const path = resolve(folder, filename);
      if ((await stat(path)).size > maxFile) throw Error();
      return readFile(path);
    });
    console.log('Offline restore passed.', summary);
  } catch {
    console.error(
      'Restore check failed. Check the JSON, release version and original flyer files. No live data changed.',
    );
    process.exitCode = 1;
  }
}
