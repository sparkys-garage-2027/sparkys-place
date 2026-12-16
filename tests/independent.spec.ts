import { test, expect } from '@playwright/test';

test('A visitor with scripts disabled can find the date, venue, directions, flyer and jobs on a phone', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 360, height: 740 },
    javaScriptEnabled: false,
  });
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  await expect(page.locator('#menu-button')).toBeHidden();
  await page.getByRole('link', { name: 'Find a meeting', exact: true }).first().click();
  await expect(page).toHaveURL(/\/events\/list\/#calendar/);
  await expect(page.locator('#calendar-content .server-list')).toBeVisible();
  await expect(page.locator('#event-search')).toBeHidden();
  const meeting = page.locator('.server-event').filter({ hasText: 'Share Your Disease' }).first();
  await expect(meeting.locator('time')).toContainText('Saturday');
  await expect(meeting).toContainText('Suite 10-E');
  await expect(meeting.getByRole('link', { name: 'Get directions' })).toHaveAttribute(
    'href',
    /^https:\/\/www.google.com\/maps\/dir/,
  );
  await expect(meeting.getByRole('link', { name: 'View flyer' })).toHaveAttribute(
    'href',
    '/flyers/saturday.pdf',
  );
  // The Wednesday description also names this group, so match the meeting title.
  const midweek = page
    .locator('.server-event')
    .filter({ has: page.getByRole('heading', { name: 'Full Throttle Recovery Group', exact: true }) })
    .first();
  await expect(midweek).toContainText('7:00 PM – 8:00 PM Pacific');
  await expect(midweek).not.toContainText(/8:30 PM|confirm the end time/);
  await expect(midweek.getByRole('link', { name: 'View flyer' })).toHaveAttribute(
    'href',
    '/flyers/tuesday.pdf',
  );
  const study = page.locator('.server-event').filter({ hasText: 'NA Book Study' }).first();
  await expect(study.locator('time')).toContainText('Wednesday');
  await expect(study.getByRole('link', { name: 'View flyer' })).toHaveAttribute(
    'href',
    '/flyers/wednesday.pdf',
  );
  await expect(study).toContainText('Suite 10-E');
  const monday = page.locator('.server-event').filter({ hasText: 'Riverside Fireside Chat' }).first();
  await expect(monday.locator('time')).toContainText('Monday');
  await expect(monday.getByRole('link', { name: 'Get directions' })).toHaveAttribute('href', /Suite%2010-E/);
  await expect(monday.getByRole('link', { name: 'View flyer' })).toHaveAttribute(
    'href',
    '/flyers/monday.pdf',
  );
  await expect(monday).not.toContainText('Suite 10-C');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.locator('.subscribe summary').click();
  const outlook = new URL((await page.locator('.subscribe-outlook').getAttribute('href'))!);
  expect(outlook.searchParams.get('url')).toEqual(
    await page.locator('.subscribe-apple').getAttribute('href'),
  );
  await page.getByRole('navigation', { name: 'Main' }).getByText('Looking for a job?').click();
  await page.locator('summary').click();
  await expect(page.getByRole('link', { name: /Open Arena/ })).toBeVisible();
  await page.close();
});

test('A failed interactive refresh keeps the readable server schedule', async ({ page }) => {
  await page.route('**/api/site/?action=calendar', (route) => route.abort());
  await page.goto('/events/list/?date=2026-12-19');
  await expect(page.locator('#calendar-content .note')).toContainText('Please call');
  await expect(page.locator('.server-event time').first()).toHaveAttribute('datetime', '2026-12-19');
  await expect(page.locator('#event-search')).toBeDisabled();
  await expect(page.locator('#print-schedule')).toBeEnabled();
});

test('A meeting calendar retry recovers from a transient failure without losing the month', async ({
  page,
}) => {
  await page.route('**/api/site/?action=calendar', (route) => route.abort(), { times: 1 });
  await page.goto('/events/month/?date=2026-12-19#calendar');
  const fallback = page.locator('.calendar-recovery');
  await expect(fallback.getByRole('alert')).toContainText('951-324-1032');
  await expect(fallback.getByRole('link', { name: 'See upcoming dates' })).toHaveAttribute(
    'href',
    '/events/list/#calendar',
  );
  await fallback.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('#period-name')).toContainText('December 2026');
  await expect(page.locator('#event-search')).toBeEnabled();
  await expect(fallback).toHaveCount(0);
});

test('The first screen links to the next live meeting in Pacific time', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T06:01:00Z'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const next = page.locator('#next-date');
  await expect(next).toHaveText('Next meeting · Mon, Dec 21 at 7:00 PM · Suite 10-E');
  await expect(next).toBeInViewport();
  await next.click();
  await expect(page).toHaveURL(/date=2026-12-21/);
  await expect(page.locator('#event-date')).toHaveText('Monday, December 21, 2026');
});

test('Bookmarks from before the new Saturday schedule preserve the historical end time', async ({ page }) => {
  for (const date of ['2026-12-05', '2026-12-12']) {
    await page.goto('/event/?id=saturday-open-recovery&date=' + date);
    await expect(page.locator('#event-time')).toHaveText('8:00 PM – 9:30 PM Pacific');
    await expect(page.locator('#event-flyer')).toBeHidden();
  }
});
