import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { tuesday } from '../src/lib/schedule';

test.beforeEach(async ({ page }) => {
  // 10 PM Saturday in Riverside. The 8 PM meeting has ended, but it is still Saturday.
  await page.clock.setFixedTime(new Date('2026-12-20T06:00:00Z'));
});

test('Default list starts with upcoming meetings while explicit dates keep the whole day', async ({
  page,
}) => {
  const first = page.locator('#calendar-content time').first();
  await page.goto('/events/list/#calendar');
  await expect(first).toHaveAttribute('datetime', '2026-12-21');
  await page.goto('/events/list/?date=2026-12-19#calendar');
  await expect(first).toHaveAttribute('datetime', '2026-12-19');
  await expect(page.locator('.meeting-time').first()).toContainText('Past');
  await page.locator('#today').click();
  await expect(first).toHaveAttribute('datetime', '2026-12-21');
  await expect(page).toHaveURL(/\/events\/list\/#calendar$/);
  await page.reload();
  await expect(first).toHaveAttribute('datetime', '2026-12-21');
  await page.clock.setFixedTime(new Date('2026-12-20T04:30:00Z'));
  await page.reload();
  await expect(first).toHaveAttribute('datetime', '2026-12-19');
});

test('Tentative dates show a call cue on cards, the month grid and printouts', async ({ page }) => {
  await page.route('**/api/site/?action=calendar', (route) =>
    route.fulfill({ json: { series: [{ ...tuesday, tentative: true }] } }),
  );
  await page.goto('/');
  await expect(page.locator('#upcoming .meeting').first()).toContainText('Tentative');
  await expect(page.locator('#upcoming a[href="tel:+19513241032"]')).toBeVisible();
  await page.goto('/events/month/');
  await expect(page.locator('.month .grid-link[href$="date=2026-12-22"]')).toContainText('Tentative');
  const note = page.locator('#calendar-content .schedule-note');
  await expect(note.getByRole('link')).toHaveAttribute('href', 'tel:+19513241032');
  await page.emulateMedia({ media: 'print' });
  await expect(note).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await page.locator('#event-search').fill('Monday');
  await expect(note).toHaveCount(0);
});
test('Cancellations stay visible without invitations or a misleading next meeting', async ({ page }) => {
  await page.route('**/api/site/?action=calendar', (route) =>
    route.fulfill({ json: { series: [{ ...tuesday, changes: { '2026-12-22': { cancelled: true } } }] } }),
  );
  await page.goto('/');
  await expect(page.locator('#next-date')).toContainText('Dec 29');
  await expect(page.locator('#upcoming')).toContainText(/Canceled.*December 22/);
  await page.goto('/events/month/');
  await expect(page.locator('.month .grid-link.canceled')).toContainText('Canceled');
  await expect(page.locator('#next-meeting')).toHaveAttribute('href', /date=2026-12-29/);
  await page.goto('/events/list/');
  const first = page.locator('.meeting').first();
  await expect(first).toContainText('Canceled');
  await expect(first.locator('a')).toHaveCount(0);
  await expect(first).not.toContainText(/Suite|flyer|directions/i);
  await expect(page.locator('.meeting').nth(1).locator('time')).toHaveAttribute('datetime', '2026-12-29');
  await page.emulateMedia({ media: 'print' });
  await expect(first).toBeVisible();
});

test('Weekday searches match only the requested day, including separate NA meetings', async ({ page }) => {
  await page.goto('/events/list/#calendar');
  const search = page.locator('#event-search');
  const dates = page.locator('.event-list .meeting time');
  await expect(dates.first()).toHaveAttribute('datetime', '2026-12-21');
  for (const [day, short, first] of [
    ['Monday', 'Mon.', '2026-12-21'],
    ['Saturday', 'Sat.', '2026-12-26'],
    ['Tuesday', 'TUES', '2026-12-22'],
    ['Wednesday', 'Wed', '2026-12-23'],
  ] as const) {
    for (const query of [day.toLowerCase(), short, 'Every ' + day]) {
      await search.fill(query);
      await expect(dates.first()).toHaveAttribute('datetime', first);
      await expect(dates).toHaveCount(4);
      await expect(page.locator('.meeting time:not([aria-label^="' + day + ',"])')).toHaveCount(0);
      await expect(page.locator('.meeting.past')).toHaveCount(0);
    }
  }
  await search.fill('Book Study');
  await expect(dates).toHaveCount(4);
  // Both nights belong to the same directory group, but are distinct meetings.
  await search.fill('Full Throttle Recovery Group');
  await expect(dates).toHaveCount(8);
  await expect(page.locator('.meeting h3 a[href*="id=open-na-tuesday&"]')).toHaveCount(4);
  await expect(page.locator('.meeting h3 a[href*="id=open-na-wednesday&"]')).toHaveCount(4);
  await search.fill('AA');
  await expect(dates).toHaveCount(4);
  await expect(page.locator('.meeting').first()).toContainText('Suite 10-C');
  await search.fill('No matching example');
  await expect(dates).toHaveCount(0);
  await expect(page.locator('.empty')).toContainText('No matching events');
  const resources = page.locator('.empty').getByRole('link', { name: /Resources/ });
  await expect(resources).toHaveAttribute('href', '/resources/');
  await expect(page).toHaveURL(/\/events\/list\/#calendar$/);
  await resources.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/resources\/$/);
});

test('A weekday filter keeps past and upcoming dates distinct on the mobile month view', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/events/month/?date=2026-12-19#calendar');
  await expect(page.locator('.month')).toBeVisible();
  await page.locator('#event-search').fill('saturday');
  const earlier = page.locator('.meeting.past');
  await expect(earlier.first()).toBeVisible();
  await expect(earlier.first().locator('.meeting-time')).toContainText('Past');
  await expect(earlier.first().locator('time')).toHaveAttribute('datetime', '2026-12-05');
  const upcoming = page.locator('.meeting:not(.past)');
  await expect(upcoming).toHaveCount(1);
  await expect(upcoming.locator('time')).toHaveAttribute('datetime', '2026-12-26');
  await expect(upcoming).toContainText('Share Your Disease');
  await expect(page.locator('#next-meeting')).toHaveAttribute('href', /date=2026-12-26/);
});

test('An off-day link points to the schedule while a confirmed cancellation stays explicit', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/event/?id=open-na&date=2026-12-17');
  await expect(page.locator('#detail-type')).toHaveText('Thursday, December 17, 2026');
  await expect(page.locator('#event-title')).toHaveText('No meeting on this date');
  await expect(page.locator('#event-info')).toBeHidden();
  const next = page.locator('#event-status').getByRole('link', { name: /upcoming meetings/i });
  await next.click();
  await expect(page).toHaveURL(/\/events\/list\/#calendar$/);
  await expect(page.locator('.meeting time').first()).toHaveAttribute('datetime', '2026-12-21');
  await page.route('**/api/site/?action=calendar', (route) =>
    route.fulfill({ json: { series: [{ ...tuesday, changes: { '2026-12-22': { cancelled: true } } }] } }),
  );
  await page.goto('/event/?id=open-na&date=2026-12-22');
  await expect(page.locator('#event-title')).toHaveText('This meeting has been canceled.');
  await expect(page.locator('#event-info')).toBeHidden();
});

test('Month retains past events and offers a keyboard shortcut to the next date', async ({ page }) => {
  await page.goto('/events/month/?date=2026-12-19#calendar');
  const links = page.locator('.date-cell:not(.outside) .grid-link');
  await expect(links.first()).toHaveAccessibleName(/Past .*Saturday, December 5, 2026/);
  await expect(page.locator('.current .day-link')).toHaveAccessibleName(/1 past event/);
  await expect(page.locator('.grid-link:not(.past)').first()).toHaveAccessibleName(
    /Monday, December 21, 2026/,
  );
  await page.locator('#event-search').focus();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#next-meeting')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#event-date')).toHaveText('Monday, December 21, 2026');
  await page.locator('#back').click();
  await expect(page).toHaveURL(/\/events\/month\/\?date=2026-12-21#calendar$/);
});

test('A mobile visitor can find directions and check privacy before exporting', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto('/events/list/#calendar');
  const next = page.locator('.meeting h3 a').first();
  await expect(next).toContainText('Details & directions');
  await next.click();
  const directions = page.locator('#event-directions');
  await expect(directions).toHaveAttribute('href', /Suite%2010-C/);
  await expect(page.locator('#event-google')).toHaveAttribute('href', /Suite\+10-C/);
  await expect(page.locator('#event-flyer')).toHaveAttribute('href', '/flyers/monday.pdf');
  await expect(directions).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#event-time')).toBeInViewport({ ratio: 1 });
  await directions.focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#event-flyer')).toBeFocused();
  await expect(page.locator('#event-export')).toHaveAccessibleDescription(/calendar.*name and location/);
  await page.goto('/events/day/?date=2026-12-19#calendar');
  await page.locator('.subscribe summary').click();
  await expect(page.locator('.subscribe a[download]')).toHaveAccessibleDescription(/private calendar/);
  await page.locator('.meeting h3 a').first().click();
  await expect(page.locator('#detail-type')).toHaveText('Past event');
  await expect(page.locator('#event-directions')).toBeHidden();
  await expect(page.locator('#event-calendar')).toBeHidden();
});

test('Month markers survive forced colors, and large text reflows on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/events/month/#calendar');
  const eventDay = page.locator('.date-cell.has-events').first();
  await expect(eventDay).toBeVisible();
  await page.emulateMedia({ forcedColors: 'active' });
  const marker = await eventDay.evaluate((day) => {
    const dot = getComputedStyle(day, '::after');
    return {
      visible: parseFloat(dot.borderWidth) > 0 && dot.borderColor !== getComputedStyle(day).backgroundColor,
    };
  });
  expect(marker.visible).toBe(true);
  await page.emulateMedia({ forcedColors: 'none' });
  await page.evaluate(() => document.documentElement.style.setProperty('font-size', '200%', 'important'));
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.target])).toEqual([]);
});

test('Old combined links keep the exact weekday and open the correct flyer', async ({ page }) => {
  for (const [date, title, slug] of [
    ['2026-12-22', 'Full Throttle Recovery Group', 'tuesday'],
    ['2026-12-23', 'NA Book Study', 'wednesday'],
  ] as const) {
    await page.goto('/event/?id=open-na&date=' + date);
    await expect(page.locator('#event-title')).toHaveText(title);
    await expect(page.locator('#event-location')).toContainText('Suite 10-E');
    await expect(page.locator('#event-flyer')).toHaveAttribute('href', '/flyers/' + slug + '.pdf');
    await expect(page.locator('#event-google')).toHaveAttribute('href', /Suite\+10-E/);
  }
});

test('Published hours and a contact for last-minute changes remain visible on every schedule', async ({
  page,
}) => {
  for (const path of ['/', '/events/list/', '/events/month/']) {
    await page.goto(path);
    const note = page.locator('.schedule-note').filter({ hasText: 'last-minute' });
    await expect(note.getByRole('link')).toHaveAttribute('href', 'tel:+19513241032');
    await expect(note).toBeVisible();
    await expect(page.locator('main')).not.toContainText('confirm the end time');
    if (path !== '/events/month/') {
      const first = page.locator('.meeting:not(.past)').filter({ hasText: 'NA Book Study' }).first();
      await expect(first).toContainText('7:00 – 8:00 PM');
    }
  }
});
