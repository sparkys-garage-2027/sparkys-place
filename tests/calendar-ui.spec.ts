import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  // 10 PM Saturday in Riverside. The 8 PM meeting has ended, but it is still Saturday.
  await page.clock.setFixedTime(new Date('2026-12-20T06:00:00Z'));
});

test('Default list starts with upcoming meetings while explicit dates keep the whole day', async ({
  page,
}) => {
  const first = page.locator('#calendar-content time').first();
  await page.goto('/events/list/#calendar');
  await expect(first).toHaveAttribute('datetime', '2026-12-26');
  await page.goto('/events/list/?date=2026-12-19#calendar');
  await expect(first).toHaveAttribute('datetime', '2026-12-19');
  await expect(page.locator('.meeting-time').first()).toContainText('Past');
  await page.locator('#today').click();
  await expect(first).toHaveAttribute('datetime', '2026-12-26');
  await expect(page).toHaveURL(/\/events\/list\/#calendar$/);
  await page.reload();
  await expect(first).toHaveAttribute('datetime', '2026-12-26');
  await page.clock.setFixedTime(new Date('2026-12-20T04:30:00Z'));
  await page.reload();
  await expect(first).toHaveAttribute('datetime', '2026-12-19');
});

test('Month retains past events and offers a keyboard shortcut to the next date', async ({ page }) => {
  await page.goto('/events/month/?date=2026-12-19#calendar');
  const links = page.locator('.date-cell:not(.outside) .grid-link');
  await expect(links.first()).toHaveAccessibleName(/Past .*Saturday, December 5, 2026/);
  await expect(page.locator('.current .day-link')).toHaveAccessibleName(/1 past event/);
  await expect(page.locator('.grid-link:not(.past)').first()).toHaveAccessibleName(
    /Saturday, December 26, 2026/,
  );
  await page.locator('#event-search').focus();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#next-meeting')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#event-date')).toHaveText('Saturday, December 26, 2026');
  await page.locator('#back').click();
  await expect(page).toHaveURL(/\/events\/month\/\?date=2026-12-26#calendar$/);
});

test('A mobile visitor can find directions and check privacy before exporting', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto('/events/list/#calendar');
  const next = page.locator('.meeting h3 a').first();
  await expect(next).toContainText('Details & directions');
  await next.click();
  const directions = page.locator('#event-directions');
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
