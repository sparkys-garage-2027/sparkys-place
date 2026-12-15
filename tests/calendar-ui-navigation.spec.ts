import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Saturday at 10 PM Pacific, after the meeting has ended.
  await page.clock.setFixedTime(new Date('2026-12-20T06:00:00Z'));
});

test('Returning from Month keeps the default list upcoming and a chosen date explicit', async ({ page }) => {
  const first = page.locator('.event-list .meeting time').first();
  await page.goto('/events/list/#calendar');
  await expect(first).toHaveAttribute('datetime', '2026-12-21');
  await page.locator('[data-switch="month"]').click();
  await expect(page.locator('.month')).toBeVisible();
  await page.locator('[data-switch="list"]').click();
  await expect(first).toHaveAttribute('datetime', '2026-12-21');
  await expect(page).toHaveURL(/\/events\/list\/#calendar$/);
  await page.goto('/events/month/?date=2026-12-19#calendar');
  await expect(page.locator('.month')).toBeVisible();
  await page.locator('[data-switch="list"]').click();
  await expect(first).toHaveAttribute('datetime', '2026-12-19');
  await expect(page.locator('.meeting-time').first()).toContainText('Past');
});

test('Back and Forward retrace a date jump and a period change without exposing search text', async ({
  page,
}) => {
  await page.goto('/events/month/?period=2026-12#calendar');
  const title = page.locator('#period-name');
  await expect(title).toHaveText('December 2026');
  await page.locator('#event-search').fill('Wednesday');
  await page.locator('#jump').fill('2027-03-10');
  await expect(title).toHaveText('March 2027');
  await page.locator('[data-move="1"]').click();
  await expect(title).toHaveText('April 2027');
  await page.goBack();
  await expect(title).toHaveText('March 2027');
  await expect(page.locator('#jump')).toHaveValue('2027-03-10');
  await page.goBack();
  await expect(title).toHaveText('December 2026');
  await page.goForward();
  await expect(title).toHaveText('March 2027');
  await expect(page.locator('#event-search')).toHaveValue('Wednesday');
  await expect(page.locator('#search-summary')).toContainText('5');
  expect(page.url()).not.toContain('Wednesday');
  expect(JSON.stringify(await page.evaluate(() => history.state))).not.toContain('Wednesday');
});

test('Invalid date input explains the allowed range and keeps the current schedule intact', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 730 });
  await page.goto('/events/day/?date=2026-12-21#calendar');
  const jump = page.getByLabel('Go to date');
  const title = page.locator('#period-name');
  await expect(title).toHaveText('Monday, December 21, 2026');
  await jump.fill('1998-04-20');
  await expect(jump).toHaveAttribute('aria-invalid', 'true');
  await expect(jump).toHaveAccessibleDescription(/2000.*2099/);
  await expect(title).toHaveText('Monday, December 21, 2026');
  await expect(page).toHaveURL(/date=2026-12-21/);
  await jump.fill('2026-12-22');
  await expect(jump).not.toHaveAttribute('aria-invalid', 'true');
  await expect(title).toHaveText('Tuesday, December 22, 2026');
  const next = page.getByRole('button', { name: 'Next day' });
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('Wednesday, December 23, 2026');
});

test('Filtered printouts identify both years and partial results while omitting the search term', async ({
  page,
}) => {
  await page.goto('/events/list/#calendar');
  await expect(page.locator('.event-list .meeting').first()).toBeVisible();
  const search = page.locator('#event-search');
  await search.fill('Weds.');
  await expect(page.locator('.event-list .meeting')).toHaveCount(4);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#period-name')).toHaveText('Dec 19, 2026 – Jan 17, 2027');
  await expect(page.locator('#search-summary')).toBeVisible();
  await expect(page.locator('#search-summary')).toContainText(/4 matching events/);
  await expect(search).toBeHidden();
  await expect(page.locator('main')).not.toContainText('Weds.');
  await page.emulateMedia({ media: 'screen' });
  await search.clear();
  await expect(page.locator('.event-list .meeting')).toHaveCount(16);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#search-summary')).toBeHidden();
});

test('The tablet month has a marker key and a keyboard route to the full list at normal and double text size', async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/events/month/?date=2026-12-19#calendar');
  await expect(page.locator('.month')).toBeVisible();
  for (const size of ['100%', '200%']) {
    await page.evaluate(async (size) => {
      document.documentElement.style.fontSize = size;
      await document.fonts.ready;
    }, size);
    await expect(page.locator('.month-key')).toContainText('Upcoming');
    await expect(page.locator('.month-key')).toContainText('Past');
    await expect(page.locator('.month-key')).toBeVisible();
    await expect(page.locator('.grid-link').first()).toBeHidden();
    const firstMeeting = page.locator('.event-list .meeting h3 a').first();
    await expect(firstMeeting).toBeVisible();
    await page.locator('.day-link').first().focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Skip to meeting list' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(firstMeeting).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      1,
    );
  }
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.month-key')).toBeHidden();
  await expect(page.locator('.meeting').first()).toBeVisible();
});
