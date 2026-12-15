import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handout } from '../src/build/meeting-flyers';
import { rehearse } from '../scripts/rehearse-calendar';
import { monday, tuesday, wednesday, saturday } from '../src/lib/schedule';
import { digest } from '../src/server/auth';

test('A backup reproduces the public calendar, private series, cancellations and one-date flyers offline', async () => {
  const bytes = await handout('/flyers/open-na.pdf');
  const filename = digest(bytes) + '.pdf';
  const path = '/api/site?action=flyer&file=' + filename;
  const restored = {
    format: 'sparkys-place-calendar-v1',
    savedAt: new Date().toISOString(),
    series: [
      { ...saturday, changes: { '2026-12-19': { cancelled: true }, '2026-12-26': { flyer: path } } },
      monday,
      wednesday,
      { ...tuesday, published: false },
    ],
  };
  const loadFile = async (name: string) => {
    assert.equal(name, filename);
    return bytes;
  };
  assert.deepEqual(await rehearse(restored, loadFile), { series: 4, published: 3, flyers: 5 });
  await assert.rejects(
    rehearse(restored, async () => new Uint8Array()),
    /flyer/,
  );
  await assert.rejects(rehearse({ ...restored, series: [tuesday, tuesday] }, loadFile), /Duplicate/);
  await assert.rejects(rehearse({ ...restored, series: [tuesday] }, loadFile), /Unexpected series/);
  await assert.rejects(rehearse({ ...restored, messages: [] }, loadFile), /valid calendar/);
  await assert.rejects(
    rehearse({ ...restored, series: [{ ...tuesday, flyer: '../private' }] }, loadFile),
    /valid calendar/,
  );
});

test('A pre-split export can be restored offline without publishing hidden NA meetings', async () => {
  const legacy = {
    ...tuesday,
    id: 'open-na',
    title: 'Open NA Meeting',
    days: [2, 3],
    flyer: '/flyers/open-na.pdf',
    published: false,
  };
  const result = await rehearse(
    { format: 'sparkys-place-calendar-v1', savedAt: new Date().toISOString(), series: [legacy, saturday] },
    async () => {
      throw Error('Unexpected upload');
    },
  );
  assert.deepEqual(result, { series: 4, published: 2, flyers: 5 });
});
