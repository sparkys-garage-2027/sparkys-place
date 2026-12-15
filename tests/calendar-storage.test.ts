import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialSchedule, monday, tuesday, wednesday, saturday } from '../src/lib/schedule';
import { service } from '../src/server/service';
import { encode, keyFor, legacyNAId, type Bucket } from '../src/server/storage';
import { publicList } from '../src/server/public-list';
import { fixtures } from './support';

const origin = 'https://calendar.invalid';
const damaged = new TextEncoder().encode('{"description":"withheld fixture"');
const combined = { ...tuesday, id: legacyNAId, title: 'Open NA Meeting', days: [2, 3] };
const get = (store: Bucket, action: string, staff = false, method = 'GET') =>
  service(new Request(origin + '/api/site?action=' + action, { method }), {
    store,
    identity: async () => staff,
  });

test('One unreadable series leaves three live, original bytes untouched and a staff-only repair notice', async () => {
  const { store } = fixtures();
  const key = keyFor(tuesday.id);
  for (const s of initialSchedule) await store.write(keyFor(s.id), encode(s), null);
  const invalidUTF8 = encode({ ...tuesday, description: 'test' });
  invalidUTF8[Buffer.from(invalidUTF8).indexOf('test')] = 255;
  for (const bytes of [damaged, invalidUTF8, encode({ ...tuesday, published: 'false' }), encode(wednesday)]) {
    await store.write(key, bytes, store.files.get(key)!.revision);
    const previous = structuredClone(store.files);
    const data = await get(store, 'calendar');
    assert.equal(data.status, 200);
    assert.deepEqual(await data.json(), { series: [monday, wednesday, saturday] });
    const subscription = await get(store, 'feed');
    assert.equal(subscription.status, 200);
    const ics = (await subscription.text()).replaceAll('\r\n ', '');
    for (const s of [monday, wednesday, saturday]) assert.ok(ics.includes('SUMMARY:' + s.title));
    assert.doesNotMatch(
      ics,
      /withheld fixture|open-na-tuesday|SUMMARY:Full Throttle|<h3>Full Throttle|unreadable/,
    );
    const head = await get(store, 'feed', false, 'HEAD');
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
    const list = await publicList(
      new Request(origin + '/events/list/?date=2026-12-21'),
      () => get(store, 'calendar'),
      '<main><template id="live-dates"></template></main>',
    );
    assert.equal(list.status, 200);
    const html = await list.text();
    assert.match(html, /NA Book Study/);
    assert.doesNotMatch(
      html,
      /withheld fixture|open-na-tuesday|SUMMARY:Full Throttle|<h3>Full Throttle|unreadable/,
    );
    for (const action of ['editor', 'backup']) assert.equal((await get(store, action)).status, 401);
    const staff = await get(store, 'editor', true);
    assert.equal(staff.status, 200);
    assert.match(staff.headers.get('cache-control')!, /no-store/);
    const payload = await staff.json();
    assert.equal(payload.entries.length, 3);
    assert.deepEqual(payload.unreadable, [key]);
    assert.doesNotMatch(JSON.stringify(payload), /withheld fixture/);
    const backup = await get(store, 'backup', true);
    assert.equal(backup.status, 409);
    assert.doesNotMatch(await backup.text(), /withheld fixture|series\/|"series"/);
    assert.deepEqual(store.files, previous);
  }
  await store.write(key, encode({ ...tuesday, published: false }), store.files.get(key)!.revision);
  const restored = await get(store, 'backup', true);
  assert.equal(restored.status, 200);
  assert.deepEqual(await restored.json(), {
    series: [monday, { ...tuesday, published: false }, wednesday, saturday],
  });
  assert.deepEqual((await (await get(store, 'editor', true)).json()).unreadable, []);
});

test('A blocked child wins over its old combined source and bad parents never repopulate missing weekdays', async () => {
  const { store } = fixtures();
  const read = async () => (await (await get(store, 'calendar')).json()).series;
  await store.write(keyFor(legacyNAId), encode(combined), null);
  await store.write(keyFor(tuesday.id), damaged, null);
  assert.deepEqual(
    (await read()).map((s: { id: string }) => s.id),
    [monday.id, wednesday.id, saturday.id],
  );
  await store.write(keyFor(legacyNAId), damaged, store.files.get(keyFor(legacyNAId))!.revision);
  assert.deepEqual(await read(), [monday, saturday]);
  const saved = { ...wednesday, title: 'Staff update' };
  await store.write(keyFor(wednesday.id), encode(saved), null);
  assert.deepEqual(await read(), [monday, saved, saturday]);
  assert.equal((await get(store, 'backup', true)).status, 409);
});

test('No damaged identifiers, errors, hidden details or malformed bytes leave the staff view', async () => {
  const { store } = fixtures();
  const privateKey = keyFor('internal-fixture');
  await store.write(privateKey, damaged, null);
  for (const action of ['calendar', 'feed']) {
    const res = await get(store, action);
    assert.equal(res.status, 200);
    assert.doesNotMatch(
      JSON.stringify([...res.headers]) + (await res.text()),
      /internal-fixture|withheld fixture|unreadable/,
    );
  }
  assert.deepEqual((await (await get(store, 'editor', true)).json()).unreadable, [privateKey]);
});

test('Failed list, interrupted read and missing listed records remain availability errors', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { store } = fixtures();
  for (const s of initialSchedule) await store.write(keyFor(s.id), encode(s), null);
  const fail = async () => {
    throw Error('private outage detail');
  };
  for (const outage of [
    { ...store, list: fail },
    { ...store, read: async (key: string) => (key === keyFor(monday.id) ? fail() : store.read(key)) },
    { ...store, read: async () => null },
  ]) {
    for (const action of ['calendar', 'feed', 'editor', 'backup']) {
      const response = await get(outage, action, true);
      assert.equal(response.status, 503);
      assert.match(response.headers.get('cache-control')!, /no-store/);
      assert.doesNotMatch(await response.text(), /private outage|BEGIN:VCALENDAR|series\//);
    }
  }
});

test('A matching revision cannot overwrite damaged data, and healthy staff edits still succeed', async () => {
  const { store } = fixtures();
  const key = keyFor(tuesday.id);
  await store.write(key, damaged, null);
  const original = structuredClone(store.files.get(key)!);
  const post = (record: typeof tuesday, revision: string | null) =>
    service(
      new Request(origin + '/api/site?action=save', {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json' },
        body: JSON.stringify({ record, revision }),
      }),
      { store, identity: async () => true },
    );
  assert.equal((await post(tuesday, original.revision)).status, 409);
  assert.equal((await post(tuesday, null)).status, 409);
  const updated = { ...saturday, title: 'Saturday test update' };
  assert.equal((await post(updated, null)).status, 200);
  assert.deepEqual(store.files.get(key), original);
  assert.deepEqual(await (await get(store, 'calendar')).json(), { series: [monday, wednesday, updated] });
});

test('A calendar with no readable public records reports an outage and still guides staff', async () => {
  const { store } = fixtures();
  for (const entry of initialSchedule) await store.write(keyFor(entry.id), damaged, null);
  for (const action of ['calendar', 'feed']) assert.equal((await get(store, action)).status, 503);
  const editor = await get(store, 'editor', true);
  assert.equal(editor.status, 200);
  const report = await editor.json();
  assert.deepEqual(report.entries, []);
  assert.deepEqual(report.unreadable, initialSchedule.map((s) => keyFor(s.id)).sort());
  assert.equal((await get(store, 'backup', true)).status, 409);
});
