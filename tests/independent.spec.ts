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
  const meeting = page.locator('.server-event').filter({ hasText: 'Saturday Night' }).first();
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
});

test('The first screen links to the next live meeting in Pacific time', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T06:01:00Z'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const next = page.locator('#next-date');
  await expect(next).toHaveText('Next meeting · Sat, Dec 26 at 8:00 PM');
  await expect(next).toBeInViewport();
  await next.click();
  await expect(page).toHaveURL(/date=2026-12-26/);
  await expect(page.locator('#event-date')).toHaveText('Saturday, December 26, 2026');
});
