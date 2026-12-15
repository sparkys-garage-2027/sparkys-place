import { expect, test, type Page } from '@playwright/test';
import { saturday } from '../src/lib/schedule';

const id = Date.now() + '-11111111-2222-4333-8444-555555555555';
const message = { id, name: 'Sample visitor', email: 'visitor@example.org', message: 'Private test inquiry' };

// Exercise the staff screens without logging in or sending a real inquiry.
async function workspace(page: Page, record = saturday) {
  await page.route(
    (url) => url.pathname.replace(/\/$/, '') === '/api/site',
    async (route) => {
      const action = new URL(route.request().url()).searchParams.get('action');
      if (action === 'session') return route.fulfill({ json: { provider: 'owner', signedIn: true } });
      if (action === 'editor')
        return route.fulfill({
          json: { entries: [{ record, revision: null }], noticeConfigured: false },
        });
      if (action === 'inbox') return route.fulfill({ json: { ids: [id] } });
      if (action === 'message') return route.fulfill({ json: message });
      return route.fulfill({ status: 500, json: { error: 'Unexpected request' } });
    },
  );
  await page.goto('/admin/');
  await expect(page.locator('#record-list')).toContainText(saturday.title);
}

test('closing an inquiry or leaving the inbox removes its private details', async ({ page }) => {
  await workspace(page);
  const list = page.locator('#messages');
  await page.locator('#show-inbox').click();
  await list.locator('summary').click();
  await expect(list).toContainText(message.message);
  await list.locator('summary').click();
  await expect(list).not.toContainText(message.message);
  await expect(list).not.toContainText(message.name);
  await expect(list.locator('a')).toHaveCount(0);
  await list.locator('summary').click();
  await expect(list).toContainText(message.email);
  await page.locator('#show-schedule').click();
  await expect(list).toBeEmpty();
});

test('an expired session clears the private workspace and offers a fresh sign-in', async ({ page }) => {
  await workspace(page);
  await page.locator('#show-inbox').click();
  await page.locator('#messages summary').click();
  await expect(page.locator('#messages')).toContainText(message.message);
  await page.route(
    (url) => url.searchParams.get('action') === 'editor',
    (route) => route.fulfill({ status: 401, json: { error: 'Sign in again.' } }),
  );
  await page.locator('#show-schedule').click();
  await expect(page.getByRole('link', { name: 'Sign in again' })).toHaveAttribute('href', '/admin/');
  await expect(page.locator('#messages')).toBeEmpty();
  await expect(page.locator('#staff-nav')).toBeHidden();
  await expect(page.locator('#record-list')).toBeEmpty();
});

test('an interrupted sign-out conceals messages immediately and permits a retry', async ({ page }) => {
  await workspace(page);
  await page.locator('#show-inbox').click();
  await page.locator('#messages summary').click();
  await expect(page.locator('#messages')).toContainText(message.message);
  await page.locator('#logout').click();
  await expect(page.locator('#messages')).toBeEmpty();
  await expect(page.locator('#staff-nav')).toBeHidden();
  await expect(page.locator('#staff-state')).toContainText('Sign out again');
  await expect(page.locator('#logout')).toBeEnabled();
});

test('a confirmed save with a failed refresh gives a safe way back without a second write', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await workspace(page);
  let writes = 0;
  await page.route(
    (url) => url.searchParams.get('action') === 'save',
    (route) => {
      writes++;
      return route.fulfill({ json: { ok: true } });
    },
  );
  await page.route(
    (url) => url.searchParams.get('action') === 'editor',
    (route) => route.fulfill({ status: 503, json: { error: 'Temporary refresh failure.' } }),
    { times: 1 },
  );
  await page.getByRole('button', { name: 'Unpublish' }).click();
  await page.locator('#publish').click();
  await expect(page.locator('#staff-state')).toContainText('Saved');
  await expect(page.locator('#publish')).toBeHidden();
  await page.locator('#show-schedule').click();
  await expect(page.locator('#records')).toBeVisible();
  expect(writes).toBe(1);
});

test('an in-flight inquiry cannot repopulate the inbox after sign-out starts', async ({ page }) => {
  await workspace(page);
  const delayed = Promise.withResolvers<void>();
  const matches = (url: URL) => url.searchParams.get('action') === 'message';
  await page.route(matches, async (route) => {
    await delayed.promise;
    await route.fulfill({ json: message });
  });
  await page.locator('#show-inbox').click();
  const started = page.waitForRequest((request) => matches(new URL(request.url())));
  await page.locator('#messages summary').click();
  await started;
  await page.locator('#logout').click();
  await expect(page.locator('#staff-state')).toContainText('Sign out again');
  const reply = page.waitForResponse((response) => matches(new URL(response.url())));
  delayed.resolve();
  await (await reply).finished();
  await expect(page.locator('#messages')).toBeEmpty();
  await expect(page.locator('#staff-state')).toContainText('Sign out again');
});

test('Staff can get to the calendar quickly on mobile without a visitor menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await workspace(page);
  await expect(page.getByRole('banner').getByRole('link', { name: 'View site' })).toHaveAttribute(
    'href',
    '/',
  );
  await expect(page.locator('#logout')).toBeInViewport({ ratio: 1 });
  await expect(
    page.locator('#record-list .record').first().getByRole('button', { name: 'Manage dates' }),
  ).toBeInViewport({ ratio: 1 });
  await page.locator('#show-inbox').click();
  await expect(page.locator('#alert-status')).toBeHidden();
  await expect(page.locator('#inbox')).toContainText('30 days');
});

for (const single of [true, false])
  test(
    'Staff see why a changed ' + (single ? 'date' : 'series') + ' will not show its old printed time',
    async ({ page }) => {
      await workspace(page);
      if (single) {
        await page.getByRole('button', { name: 'Manage dates' }).click();
        await page.getByRole('button', { name: 'Edit date' }).first().click();
      } else await page.getByRole('button', { name: 'Edit series' }).click();
      await page.locator('[name="startTime"]').fill('19:45');
      await page.locator('#editor [type="submit"]').click();
      await expect(page.locator('#summary')).toContainText('The printed flyer no longer matches');
      await expect(page.locator('#summary a')).toHaveCount(0);
      await page.locator('#return-editor').click();
      await page.locator('[name="startTime"]').fill('20:00');
      await page.locator('#editor [type="submit"]').click();
      await expect(page.locator('#summary a')).toHaveAttribute('href', '/flyers/saturday.pdf');
    },
  );

test('Staff can confirm a series from a source listing without re-entering dates', async ({ page }) => {
  await workspace(page, { ...saturday, tentative: true });
  await expect(page.locator('#record-list')).toContainText('Tentative');
  await page.getByRole('button', { name: 'Edit series' }).click();
  const provisional = page.getByRole('checkbox', { name: /tentative/i });
  await expect(provisional).toBeChecked();
  await provisional.uncheck();
  await page.locator('#editor button[type="submit"]').click();
  await expect(page.locator('#review')).toContainText('Confirmed');
  let payload;
  await page.route(
    (url) => url.searchParams.get('action') === 'save',
    async (route) => {
      payload = route.request().postDataJSON().record;
      await route.fulfill({ json: { ok: true } });
    },
  );
  await page.getByRole('button', { name: 'Publish series' }).click();
  await expect(page.locator('#staff-state')).toContainText('Saved');
  expect(payload).toEqual({ ...saturday, tentative: false });
});

test('A damaged meeting is identified privately, blocks backups and clears on repair or sign-out', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await workspace(page);
  let damaged = true;
  const filename = 'series/hidden-fixture.json';
  await page.route(
    (url) => url.searchParams.get('action') === 'editor',
    (route) =>
      route.fulfill({
        json: {
          entries: [{ record: saturday, revision: null }],
          noticeConfigured: false,
          unreadable: damaged ? [filename] : [],
        },
      }),
  );
  await page.locator('#show-schedule').click();
  const warning = page.locator('#record-list [role="alert"]');
  await expect(warning).toContainText(filename);
  await expect(warning).toContainText('site manager');
  await expect(page.locator('#export-calendar')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Edit series' })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  damaged = false;
  await page.locator('#show-schedule').click();
  await expect(warning).toHaveCount(0);
  await expect(page.locator('#export-calendar')).toBeEnabled();
  damaged = true;
  await page.locator('#show-schedule').click();
  await expect(warning).toContainText(filename);
  await page.locator('#logout').click();
  await expect(page.locator('#record-list')).toBeEmpty();
});

test('The staff export rechecks the server before downloading a backup', async ({ page }) => {
  await workspace(page);
  let downloads = 0;
  page.on('download', () => downloads++);
  await page.route(
    (url) => url.searchParams.get('action') === 'backup',
    (route) =>
      route.fulfill({
        status: 409,
        json: { error: 'Backup paused. Select Calendar to see which meeting files need repair.' },
      }),
  );
  await page.locator('#export-calendar').click();
  await expect(page.locator('#staff-state')).toContainText('Backup paused.');
  expect(downloads).toBe(0);
});
