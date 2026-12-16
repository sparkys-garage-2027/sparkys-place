import { test, expect, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { rehearse } from '../scripts/rehearse-calendar';
import { site } from '../src/data/site';
import { partnerReferral } from '../src/lib/arena';

async function staffShot(page: Page, selector: string, name: string) {
  if (process.env.STAFF_GUIDE === '1') {
    await page.evaluate(async () => {
      (document.activeElement as HTMLElement)?.blur();
      await document.fonts.ready;
    });
    await page.locator(selector).screenshot({
      path: 'docs/images/' + name + '.jpg',
      type: 'jpeg',
      quality: 80,
      animations: 'disabled',
    });
  }
}
async function accessible(page: Page) {
  const result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
}

test('Staff can share one flyer across weekdays, cancel and restore one date, and manage a private inquiry', async ({
  page,
  browser,
}) => {
  const password = randomBytes(24).toString('base64url');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/admin/');
  await expect(page.locator('#login-title')).toHaveText('Set up staff access');
  await expect(page.getByLabel('One-time setup code')).toHaveAccessibleDescription(/private setup file/);
  await accessible(page);
  await page.locator('[name=code]').fill(process.env.TEST_CODE!);
  await page.locator('[name=password]').fill(password);
  await page.locator('[name=verify]').fill(password);
  await page.locator('#login-button').click();
  await expect(page.locator('#records')).toBeVisible();
  await accessible(page);
  await expect(page.locator('#code-help')).toBeHidden();
  await expect(page.locator('#alert-status')).toContainText('Email alerts are off');
  const staffMeetings = page.locator('#record-list .record');
  await expect(staffMeetings).toHaveCount(4);
  for (const [title, weekday, room] of [
    ['Riverside Fireside Chat', 'monday', '10-E'],
    ['Full Throttle Recovery Group', 'tuesday', '10-E'],
    ['NA Book Study', 'wednesday', '10-E'],
    ['Share Your Disease', 'saturday', '10-E'],
  ] as const) {
    const card = staffMeetings.filter({ hasText: title });
    await expect(card.locator('.record-location')).toContainText('Suite ' + room);
    await expect(card.getByRole('link', { name: /View flyer/ })).toHaveAttribute(
      'href',
      '/flyers/' + weekday + '.pdf',
    );
  }
  await staffShot(page, '#records', 'calendar');
  await page.locator('#new-record').click();
  const form = page.locator('#editor');
  const field = (name: string) => form.locator('[name=' + name + ']');
  const title = 'Community meeting';
  await field('title').fill(title);
  await field('startDate').fill('2030-01-07');
  await field('startTime').fill('18:00');
  await field('endTime').fill('19:30');
  await field('repeat').check();
  await expect(form.getByLabel('Monday', { exact: true })).toBeChecked();
  await form.getByLabel('Tuesday', { exact: true }).check();
  await field('until').fill('2030-03-04');
  await field('upload').setInputFiles({
    name: 'community-meeting.pdf',
    mimeType: 'application/pdf',
    buffer: readFileSync('dist/flyers/saturday.pdf'),
  });
  await accessible(page);
  await staffShot(page, '#recurrence', 'weekdays');
  await form.getByRole('button', { name: 'Preview dates' }).click();
  await expect(page.locator('#summary li')).toHaveCount(5);
  await expect(page.locator('#summary')).toContainText('Tuesday, January 8, 2030');
  await expect(page.locator('#publish')).toBeDisabled();
  await page.locator('#approve-flyer').check();
  await page.locator('#return-editor').click();
  await form.getByRole('button', { name: 'Preview dates' }).click();
  await expect(page.locator('#approve-flyer')).not.toBeChecked();
  await page.locator('#approve-flyer').check();
  await expect(page.locator('#publish')).toBeEnabled();
  await accessible(page);
  await staffShot(page, '#review', 'publish');
  await page.locator('#publish').click();
  const record = page.locator('#record-list .record').filter({ hasText: title });
  await expect(record).toBeVisible();
  const [downloadData] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export-calendar').click(),
  ]);
  expect(downloadData.suggestedFilename()).toMatch(/^sparkys-calendar-\d{4}-\d{2}-\d{2}\.json$/);
  const backup = JSON.parse(readFileSync(await downloadData.path(), 'utf8'));
  expect(Object.keys(backup).sort()).toEqual(['format', 'savedAt', 'series']);
  expect(backup.series).toContainEqual(expect.objectContaining({ title, days: [1, 2], until: '2030-03-04' }));
  expect(JSON.stringify(backup)).not.toContain(password);
  const visitor = await browser.newPage({
    baseURL: 'http://127.0.0.1:4174',
    viewport: { width: 390, height: 810 },
  });
  const day = async () => visitor.goto('/events/day/?date=2030-01-07');
  await day();
  const first = visitor.getByRole('link', { name: /View flyer for Community meeting/ });
  const flyer = await first.getAttribute('href');
  expect(flyer).toMatch(/^\/api\/site\?action=flyer&file=[a-f0-9]{64}\.pdf$/);
  const download = await visitor.request.get(flyer!);
  expect(download.headers()['content-type']).toBe('application/pdf');
  expect((await download.body()).equals(readFileSync('dist/flyers/saturday.pdf'))).toBe(true);
  expect(
    await rehearse(backup, async (name) => {
      expect(flyer).toContain(name);
      return download.body();
    }),
  ).toEqual({ series: 5, published: 5, flyers: 5 });
  await visitor.goto('/events/day/?date=2030-01-08');
  await expect(first).toHaveAttribute('href', flyer!);
  await expect(visitor.locator('#calendar-content .canceled')).toHaveCount(0);
  const manage = record.getByRole('button', { name: 'Manage dates' });
  await manage.click();
  const target = page.locator('#dates-list .record').first();
  await expect(target).toContainText('Monday, January 7, 2030');
  await target.getByRole('button', { name: 'Cancel date' }).click();
  await page.locator('#publish').click();
  await expect(record).toBeVisible();
  await day();
  await expect(visitor.locator('#calendar-content .meeting:not(.canceled)')).toHaveCount(1);
  await expect(visitor.locator('#calendar-content .meeting:not(.canceled)')).toContainText(
    'Riverside Fireside Chat',
  );
  await expect(visitor.locator('#calendar-content .canceled')).toContainText('Canceled');
  await expect(visitor.locator('#calendar-content .canceled')).toContainText('Community meeting');
  await expect(visitor.locator('#calendar-content .canceled a')).toHaveCount(0);
  await expect(first).toHaveCount(0);
  await manage.click();
  await target.getByRole('button', { name: 'Restore date' }).click();
  await page.locator('#publish').click();
  await expect(record).toBeVisible();
  await day();
  await expect(first).toHaveAttribute('href', flyer!);
  await visitor.goto('/contact/');
  await visitor.locator('#contact [name=name]').fill('Website test');
  await visitor.locator('#contact [name=email]').fill('test@example.org');
  await visitor.locator('#contact [name=message]').fill('Is the community meeting open?');
  await visitor.locator('#contact button').click();
  await expect(visitor.locator('#response')).toContainText('has reached');
  expect((await visitor.request.get('/api/site?action=inbox')).status()).toBe(401);
  await visitor.close();
  await page.locator('#logout').click();
  await expect(page.locator('#login-title')).toHaveText('Staff sign in');
  await page.locator('[name=password]').fill(password);
  await page.locator('#login-button').click();
  await page.locator('#show-inbox').click();
  await page.locator('#messages summary').click();
  await expect(page.locator('#messages')).toContainText('Is the community meeting open?');
  await expect(page.getByRole('link', { name: 'Reply by email' })).toHaveAttribute(
    'href',
    'mailto:test@example.org',
  );
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Delete message' }).click();
  await expect(page.locator('#messages')).toContainText('empty');
  await page.locator('#show-schedule').click();
  await record.getByRole('button', { name: 'Unpublish' }).click();
  await page.locator('#publish').click();
  await expect(record).toContainText('Hidden');
  await page.locator('#logout').click();
  await expect(page.locator('#login-title')).toHaveText('Staff sign in');
  expect(errors).toEqual([]);
});
test('Visitors can find a meeting, filter privately, print, subscribe and add a single date', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (req) => requests.push(req.url()));
  await page.goto('/');
  await expect(page.locator('#upcoming h3').filter({ hasText: 'Share Your Disease' })).toHaveCount(1);
  for (const name of ['Riverside Fireside Chat', 'Full Throttle Recovery Group', 'NA Book Study'])
    await expect(page.locator('#upcoming h3').filter({ hasText: name })).toHaveCount(1);
  await expect(page.locator('.donate')).toHaveAttribute('href', site.zeffy);
  await page.getByRole('link', { name: 'Find a meeting', exact: true }).first().click();
  await expect(page.locator('#calendar')).toHaveAttribute('data-view', 'list');
  await expect(page.locator('#calendar-content .meeting').first()).toBeVisible();
  await page.locator('[data-switch="month"]').click();
  await expect(page.locator('#calendar')).toHaveAttribute('data-view', 'month');
  await page.locator('#jump').fill('2027-03-10');
  await expect(page.locator('#period-name')).toHaveText('March 2027');
  await page.locator('#event-search').fill('sensitive-search');
  await expect(page.locator('#calendar-content .empty')).toBeVisible();
  expect(page.url()).not.toContain('sensitive-search');
  expect(requests.every((v) => !v.includes('sensitive-search'))).toBe(true);
  await page.locator('#event-search').clear();
  await page.locator('[data-move="1"]').click();
  await expect(page.locator('#period-name')).toHaveText('April 2027');
  await page.locator('[data-move="-1"]').click();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.month')).toBeHidden();
  await expect(page.locator('.mobile-list')).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await page.locator('.subscribe summary').click();
  await expect(page.locator('.subscribe-apple')).toHaveAttribute(
    'href',
    'webcal://sparkys-place.vercel.app/events/calendar.ics',
  );
  const subscription = await page.request.get('/events/calendar.ics');
  expect(await subscription.text()).toContain('STATUS:CONFIRMED');
  await page.locator('[data-switch="list"]').click();
  await page.locator('.event-list h3 a').filter({ hasText: 'Share Your Disease' }).first().click();
  await expect(page.locator('#event-time')).toHaveText('8:00 PM – 9:00 PM Pacific');
  await expect(page.locator('#event-directions')).toHaveAttribute('href', site.maps);
  await expect(page.locator('#event-flyer')).toHaveAttribute('href', '/flyers/saturday.pdf');
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#event-export').click()]);
  expect(readFileSync(await file.path(), 'utf8')).toContain('BEGIN:VEVENT');
  expect(
    requests.filter((url) => url.startsWith('http') && !url.startsWith('http://127.0.0.1:4174/')),
  ).toEqual([]);
});
test('Donations, jobs, directions, family resources and first-visit questions are reachable', async ({
  page,
}) => {
  await page.goto('/');
  const faq = page.locator('#first-visit details').nth(1);
  await faq.locator('summary').click();
  await faq.locator('a').click();
  await expect(page.locator('#group-2')).toContainText('Al-Anon');
  await page.locator('#main-menu a[href="/jobs/"]').click();
  const referral = partnerReferral(process.env.PUBLIC_ARENA_REFERRAL_URL);
  if (referral) {
    await expect(page.getByRole('link', { name: 'Apply through Arena' })).toHaveAttribute('href', referral);
  } else {
    await expect(page.getByRole('main')).toContainText('dedicated referral link is coming soon');
  }
  await expect(page.getByRole('link', { name: /Call Arena/ })).toHaveAttribute('href', 'tel:+19093421244');
  const apply = page.locator('a[href="https://arena.talent-trekker.com/talent-trekker/registration"]');
  await expect(apply).toBeHidden();
  await page
    .getByText(referral ? 'Prefer the general application?' : 'Already have instructions from Arena?')
    .click();
  await expect(apply).toBeVisible();
  await expect(apply).toHaveAttribute('rel', 'noreferrer');
  await expect(page.getByRole('main')).toContainText('doesn’t automatically credit');
  await expect(page.getByRole('main')).toContainText('$1');
  await expect(page.locator('form')).toHaveCount(0);
  await page.locator('footer a[href="/donations/"]').click();
  await expect(page.locator('main .btn')).toHaveAttribute('href', site.zeffy);
  await page.goto('/contact/');
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.route('https://maps.google.com/**', (r) => r.fulfill({ body: 'Test map' }));
  await page.locator('#load-map').click();
  await expect(page.locator('iframe')).toHaveAttribute('src', site.mapEmbed);
});

test('Standard HTML form reaches the local inbox with JavaScript switched off', async ({ browser }) => {
  const page = await browser.newPage({ baseURL: 'http://127.0.0.1:4174', javaScriptEnabled: false });
  await page.goto('/contact/');
  await page.locator('#contact [name=name]').fill('Test visitor');
  await page.locator('#contact [name=email]').fill('test@example.org');
  await page.locator('#contact [name=message]').fill('Is the center open?');
  await page.locator('#contact button').click();
  await expect(page).toHaveURL(/\/contact\/sent\/$/);
  await expect(page.getByRole('main')).toContainText('Thank you for getting in touch.');
  await page.close();
});

test('Calendar preserves month and day links from the original calendar', async ({ page }) => {
  await page.goto('/events/month/?period=2027-01');
  await expect(page.locator('#period-name')).toHaveText('January 2027');
  await page.goto('/events/month/?period=2027-01-09');
  await expect(page).toHaveURL(/\/events\/day\/\?date=2027-01-09/);
  await expect(page.locator('#period-name')).toHaveText('Saturday, January 9, 2027');
  await expect(page.locator('#calendar-content h3')).toContainText('Share Your Disease');
});
