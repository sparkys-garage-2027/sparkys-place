import { test, expect } from '@playwright/test';
import { monday, tuesday, wednesday } from '../src/lib/schedule';

// Wednesday in Tokyo, still Tuesday in Riverside.
test.use({ timezoneId: 'Asia/Tokyo' });
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T01:00:00Z'));
});

test('Printed dates use dark text on paper for both past and upcoming rows', async ({ page }) => {
  await page.goto('/events/list/?date=2026-12-19#calendar');
  const dates = page.locator('.event-list .day-box');
  await expect(page.locator('.meeting.past').first()).toBeVisible();
  await expect(page.locator('.meeting:not(.past)').first()).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.tools')).toBeHidden();
  // Date boxes must stay readable even when the browser prints all CSS backgrounds.
  const colors = await dates.evaluateAll((boxes) => [
    ...new Set(
      boxes.map((box) =>
        [
          getComputedStyle(box).backgroundColor,
          ...[...box.children].map((n) => getComputedStyle(n).color),
        ].join(' | '),
      ),
    ),
  ]);
  expect(colors).toEqual(['rgba(0, 0, 0, 0) | rgb(17, 17, 17) | rgb(17, 17, 17)']);
});

test('Fellowship names, initials and near-miss weekdays find the right Riverside meetings', async ({
  page,
}) => {
  await page.goto('/events/list/#calendar');
  const search = page.locator('#event-search');
  const names = page.locator('.meeting h3 a');
  await expect(names.first()).toBeVisible();
  for (const term of ['Alcoholics', 'Alcoholics Anonymous', 'AA', 'A.A.']) {
    await search.fill(term);
    await expect(names).toHaveCount(4);
    await expect(names.first()).toContainText('Riverside Fireside Chat');
  }
  for (const term of ['Narcotics', 'Narcotics Anonymous', 'NA', 'N.A.']) {
    await search.fill(term);
    await expect(names).toHaveCount(10);
    await expect(names.first()).toContainText('Full Throttle Recovery Group');
    await expect(names.nth(1)).toContainText('NA Book Study');
  }
  await search.fill('Wensday');
  await expect(names).toHaveCount(5);
  await expect(names.first()).toContainText('NA Book Study');
  await search.fill('saterday');
  await expect(names).toHaveCount(4);
  await expect(names.first()).toContainText('Share Your Disease');
  await page.emulateMedia({ media: 'print' });
  await expect(search).toBeHidden();
  await expect(page.locator('main')).not.toContainText('saterday');
  await expect(page).toHaveURL(/\/events\/list\/#calendar$/);
});

test('A word containing NA does not make a staff-edited meeting an NA result', async ({ page }) => {
  const unrelated = {
    ...tuesday,
    title: 'National service night',
    description: 'Community donations and financial support.',
  };
  await page.route('**/api/site/?action=calendar', (route) =>
    route.fulfill({ json: { series: [monday, unrelated, wednesday] } }),
  );
  await page.goto('/events/list/#calendar');
  const search = page.locator('#event-search');
  await expect(page.locator('.meeting h3').first()).toContainText('National service night');
  await search.fill('NA');
  await expect(page.locator('.meeting h3').first()).toContainText('NA Book Study');
  await expect(page.locator('.meeting')).toHaveCount(5);
  await search.fill('National');
  await expect(page.locator('.meeting h3').first()).toContainText('National service night');
});

test('Relative days and combined searches use Riverside time across local midnight', async ({ page }) => {
  await page.goto('/events/list/#calendar');
  const search = page.locator('#event-search');
  const dates = page.locator('.event-list .day-box');
  await expect(dates.first()).toHaveAttribute('datetime', '2026-12-22');
  for (const term of ['today', 'tonight', 'NA tonight']) {
    await search.fill(term);
    await expect(dates).toHaveCount(1);
    await expect(dates.first()).toHaveAttribute('datetime', '2026-12-22');
  }
  await search.fill('AA tonight');
  await expect(dates).toHaveCount(0);
  await search.fill('tomorrow');
  await expect(dates).toHaveCount(1);
  await expect(dates.first()).toHaveAttribute('datetime', '2026-12-23');
  await page.clock.setFixedTime(new Date('2026-12-23T08:00:00Z'));
  await search.fill('today');
  await expect(dates.first()).toHaveAttribute('datetime', '2026-12-23');
  await search.fill('tomorrow');
  await expect(dates).toHaveCount(0);
});

test('Tonight omits morning sessions and meetings that have already ended', async ({ page }) => {
  const morning = {
    ...tuesday,
    id: 'morning',
    startTime: '10:00',
    endTime: '11:00',
    title: 'Morning meeting',
  };
  await page.route('**/api/site/?action=calendar', (route) =>
    route.fulfill({ json: { series: [morning, tuesday] } }),
  );
  await page.clock.setFixedTime(new Date('2026-12-22T16:00:00Z'));
  await page.goto('/events/day/?date=2026-12-22#calendar');
  const search = page.locator('#event-search');
  await expect(page.locator('.meeting')).toHaveCount(2);
  await search.fill('tonight');
  await expect(page.locator('.meeting')).toHaveCount(1);
  await expect(page.locator('.meeting')).toContainText('Full Throttle Recovery Group');
  await page.clock.setFixedTime(new Date('2026-12-23T04:00:00Z'));
  await search.fill('Tonight');
  await expect(page.locator('.meeting')).toHaveCount(0);
});
